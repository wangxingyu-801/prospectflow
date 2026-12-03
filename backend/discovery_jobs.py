from threading import Lock
from uuid import UUID, uuid4

from .models import DiscoveryJob


class TooManyJobs(Exception):
    pass


class DiscoveryJobStore:
    """Bounded, process-local storage for development and API testing."""

    def __init__(self) -> None:
        self._jobs: dict[UUID, DiscoveryJob] = {}
        self._lock = Lock()

    def create(self) -> DiscoveryJob:
        with self._lock:
            active = sum(job.status in ("queued", "running") for job in self._jobs.values())
            if active >= 4:
                raise TooManyJobs

            if len(self._jobs) >= 128:
                oldest_done = next(
                    job_id
                    for job_id, job in self._jobs.items()
                    if job.status in ("succeeded", "failed")
                )
                del self._jobs[oldest_done]

            job = DiscoveryJob(id=uuid4(), status="queued")
            self._jobs[job.id] = job
            return job

    def get(self, job_id: UUID) -> DiscoveryJob | None:
        with self._lock:
            return self._jobs.get(job_id)

    def update(self, job_id: UUID, **changes) -> None:
        with self._lock:
            self._jobs[job_id] = self._jobs[job_id].model_copy(update=changes)
