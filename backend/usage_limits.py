"""Atomic daily application-level limits for calls to external providers."""

from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from .database import create_database_engine

USER_DAILY_LIMIT = 3
GLOBAL_DAILY_LIMIT = 10
LOCKS = {"search": 734922, "gemini": 734923}


def reserve_on_connection(connection, user_id: int, category: str) -> None:
    if category not in LOCKS:
        raise ValueError("Invalid usage category")
    # Serialize checking and insertion across all service processes.
    connection.execute(text("SELECT pg_advisory_xact_lock(:lock_id)"), {"lock_id": LOCKS[category]})
    counts = connection.execute(
        text("""
            SELECT COUNT(*) AS total,
                   COUNT(*) FILTER (WHERE user_id = :user_id) AS personal
            FROM api_usage
            WHERE category = :category
              AND created_at >= (date_trunc('day', CURRENT_TIMESTAMP AT TIME ZONE 'UTC') AT TIME ZONE 'UTC')
        """), {"user_id": user_id, "category": category},
    ).mappings().one()
    if counts["personal"] >= USER_DAILY_LIMIT:
        raise HTTPException(429, "Your daily limit for this feature has been reached. Resets at midnight UTC.")
    if counts["total"] >= GLOBAL_DAILY_LIMIT:
        raise HTTPException(429, "The site's daily limit for this feature has been reached. Resets at midnight UTC.")
    connection.execute(
        text("INSERT INTO api_usage (user_id, category) VALUES (:user_id, :category)"),
        {"user_id": user_id, "category": category},
    )


def reserve(user_id: int, category: str) -> None:
    try:
        engine = create_database_engine()
        try:
            with engine.begin() as connection:
                reserve_on_connection(connection, user_id, category)
        finally:
            engine.dispose()
    except (RuntimeError, SQLAlchemyError) as error:
        raise HTTPException(503, "Usage limits are unavailable; please try again later.") from error
