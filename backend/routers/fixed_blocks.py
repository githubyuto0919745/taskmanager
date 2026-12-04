from datetime import datetime

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field, model_validator
from sqlalchemy import text

from database import engine

router = APIRouter(tags=["fixed blocks"])

class FixedBlockCreate(BaseModel):
    user_id: int = Field(gt=0)
    title: str = Field(min_length=1, max_length=200)
    start_datetime: datetime
    end_datetime: datetime

    @model_validator(mode="after")
    def validate_time_range(self) -> "FixedBlockCreate":
        if self.end_datetime <= self.start_datetime:
            raise ValueError("end_datetime must be after start_datetime")
        return self

@router.get("/fixed-blocks")
def get_fixed_blocks(user_id: int = Query(gt=0)):
    with engine.connect() as connection:
        rows = connection.execute(
            text("""
                SELECT fixed_block_id, user_id, title, start_datetime, end_datetime
                FROM fixed_blocks
                WHERE user_id = :user_id
                ORDER BY start_datetime
            """),
            {"user_id": user_id},
        ).mappings().all()

    return [dict(row) for row in rows]

@router.post("/fixed-blocks", status_code=201)
def create_fixed_block(block: FixedBlockCreate):
    with engine.begin() as connection:
        user_id = connection.execute(
            text("SELECT user_id FROM users WHERE user_id = :user_id"),
            {"user_id": block.user_id},
        ).scalar_one_or_none()

        if user_id is None:
            raise HTTPException(status_code=404, detail="User not found")

        row = connection.execute(
            text("""
                INSERT INTO fixed_blocks (
                    user_id, title, start_datetime, end_datetime
                )
                VALUES (
                    :user_id, :title, :start_datetime, :end_datetime
                )
                RETURNING fixed_block_id, user_id, title,
                          start_datetime, end_datetime
            """),
            block.model_dump(),
        ).mappings().one()

    return dict(row)
