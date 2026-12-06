import json
from uuid import UUID, uuid4

from sqlalchemy import text

from .database import create_database_engine
from .models import DiscoveryJob, DiscoveryJobRequest
from .usage_limits import reserve_on_connection


class TooManyJobs(Exception):
    pass


class DiscoveryJobStore:
    """Store discovery jobs and their results in PostgreSQL."""

    def _expire_stale(self, connection) -> None:
        connection.execute(
            text(
                """
                UPDATE search_history
                SET status = 'failed',
                    error_message = 'Search timed out or the backend stopped.',
                    completed_at = CURRENT_TIMESTAMP
                WHERE status IN ('queued', 'running')
                  AND created_at < CURRENT_TIMESTAMP - INTERVAL '30 minutes'
                """
            )
        )

    def create(self, query: DiscoveryJobRequest, user_id: int) -> DiscoveryJob:
        job_id = uuid4()
        engine = create_database_engine()

        try:
            with engine.begin() as connection:
                # The transaction lock prevents concurrent submissions from
                # exceeding the active-job limit.
                connection.execute(
                    text("SELECT pg_advisory_xact_lock(734921)")
                )
                self._expire_stale(connection)

                active_count = connection.execute(
                    text(
                        """
                        SELECT COUNT(*)
                        FROM search_history
                        WHERE status IN ('queued', 'running')
                        """
                    )
                ).scalar_one()

                if active_count >= 4:
                    raise TooManyJobs

                if query.source != "demo":
                    reserve_on_connection(connection, user_id, "search")

                connection.execute(
                    text(
                        """
                INSERT INTO search_history
                    (id, keyword, market, source, status, user_id)
                VALUES
                    (:id, :keyword, :market, :source, 'queued', :user_id) 
                        """
                    ),
                    {
                        "id": job_id,
                        "keyword": query.keyword.strip(),
                        "market": query.market,
                        "source": query.source,
                        "user_id": user_id,
                    },
                )

            return DiscoveryJob(id=job_id, status="queued")
        finally:
            engine.dispose()

    def get(self, job_id: UUID, user_id: int) -> DiscoveryJob | None:
        engine = create_database_engine()

        try:
            with engine.begin() as connection:
                self._expire_stale(connection)
                row = connection.execute(
                    text(
                        """
                        SELECT id, status, source, results_json, error_message
                        FROM search_history
                        WHERE id = :id AND user_id = :user_id
                        """
                    ),
                    {"id": job_id, "user_id": user_id},
                ).mappings().one_or_none()

                if row is None:
                    return None

                sources = None
                if row["source"] in ("live", "direct") and row["status"] == "succeeded":
                    sources = [
                        dict(source)
                        for source in connection.execute(
                            text(
                                """
                                SELECT title, url, content
                                FROM search_sources
                                WHERE search_id = :id
                                ORDER BY id
                                """
                            ),
                            {"id": job_id},
                        ).mappings()
                    ]

                return DiscoveryJob(
                    id=row["id"],
                    status=row["status"],
                    results=row["results_json"],
                    sources=sources,
                    error=row["error_message"],
                )
        finally:
            engine.dispose()

    def update(self, job_id: UUID, **changes) -> None:
        status = changes["status"]
        results = changes.get("results")
        sources = changes.get("sources")
        error = changes.get("error")

        serialized_results = None
        if results is not None:
            serialized_results = json.dumps(
                [item.model_dump(mode="json", by_alias=True) for item in results]
            )

        engine = create_database_engine()

        try:
            with engine.begin() as connection:
                result = connection.execute(
                    text(
                        """
                        UPDATE search_history
                        SET status = :status,
                            results_json = CAST(:results AS jsonb),
                            error_message = :error,
                            completed_at = CASE
                                WHEN :status IN ('succeeded', 'failed')
                                THEN CURRENT_TIMESTAMP
                                ELSE NULL
                            END
                        WHERE id = :id
                          AND status IN ('queued', 'running')
                        """
                    ),
                    {
                        "id": job_id,
                        "status": status,
                        "results": serialized_results,
                        "error": error,
                    },
                )

                if result.rowcount == 0:
                    return

                if sources is not None:
                    for source in sources:
                        connection.execute(
                            text(
                                """
                                INSERT INTO search_sources
                                    (search_id, title, url, content)
                                VALUES
                                    (:search_id, :title, :url, :content)
                                ON CONFLICT (search_id, url) DO NOTHING
                                """
                            ),
                            {
                                "search_id": job_id,
                                "title": source.title,
                                "url": str(source.url),
                                "content": source.content,
                            },
                        )
        finally:
            engine.dispose()
