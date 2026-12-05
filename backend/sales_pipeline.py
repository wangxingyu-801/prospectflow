from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from typing import Literal

from .database import create_database_engine
from .auth import current_user

router = APIRouter()


class StageUpdate(BaseModel):
    stage: Literal["Discovered", "Qualified", "Contacted", "Replied"]


@router.get("/api/companies/{company_id}/pipeline")
def list_pipeline_events(company_id: int, user: dict = Depends(current_user)):
    try:
        engine = create_database_engine()
    except RuntimeError as error:
        raise HTTPException(
            503, "Database connection is not configured."
        ) from error

    try:
        with engine.connect() as connection:
            company = connection.execute(
                text("SELECT id FROM companies WHERE id = :company_id AND user_id = :user_id"),
                {"company_id": company_id, "user_id": user["id"]},
            ).first()
            if not company:
                raise HTTPException(404, "Company not found.")
            rows = connection.execute(
                text("""
                    SELECT id, stage, notes, created_at
                    FROM sales_pipeline_events
                    WHERE company_id = :company_id
                    ORDER BY created_at DESC, id DESC
                """),
                {"company_id": company_id},
            ).mappings().all()

            return [dict(row) for row in rows]
    except SQLAlchemyError as error:
        raise HTTPException(
            503, "Could not read sales progress."
        ) from error
    finally:
        engine.dispose()


@router.post("/api/companies/{company_id}/pipeline")
def update_company_stage(company_id: int, update: StageUpdate, user: dict = Depends(current_user)):
    try:
        engine = create_database_engine()
    except RuntimeError as error:
        raise HTTPException(
            503, "Database connection is not configured."
        ) from error

    try:
        with engine.begin() as connection:
            company = connection.execute(
                text("""
                    SELECT id, stage
                    FROM companies
                    WHERE id = :company_id AND user_id = :user_id
                    FOR UPDATE
                """),
                {"company_id": company_id, "user_id": user["id"]},
            ).mappings().first()

            if not company:
                raise HTTPException(404, "Company not found.")

            if company["stage"] != update.stage:
                connection.execute(
                    text("""
                        UPDATE companies
                        SET stage = :stage
                        WHERE id = :company_id AND user_id = :user_id
                    """),
                    {
                        "company_id": company_id,
                        "user_id": user["id"],
                        "stage": update.stage,
                    },
                )

                connection.execute(
                    text("""
                        INSERT INTO sales_pipeline_events
                            (company_id, user_id, stage, notes)
                        VALUES
                            (:company_id, :user_id, :stage, :notes)
                    """),
                    {
                        "company_id": company_id,
                        "user_id": user["id"],
                        "stage": update.stage,
                        "notes": "Stage updated from company profile.",
                    },
                )

            return {
                "company_id": company_id,
                "stage": update.stage,
            }

    except SQLAlchemyError as error:
        raise HTTPException(
            503, "Could not save sales progress."
        ) from error
    finally:
        engine.dispose()
