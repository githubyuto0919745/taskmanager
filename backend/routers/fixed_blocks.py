from datetime import datetime

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field, model_validator
from sqlalchemy import text

from auth import CurrentUser, get_current_user
from database import engine

router = APIRouter(tags=["fixed blocks"])

class FixedBlockCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    start_datetime: datetime
    end_datetime: datetime

    @model_validator(mode="after")
    def validate_time_range(self) -> "FixedBlockCreate":
        if self.end_datetime <= self.start_datetime:
            raise ValueError("end_datetime must be after start_datetime")
        return self

@router.get("/fixed-blocks")
def get_fixed_blocks(current_user: CurrentUser = Depends(get_current_user)):
    with engine.connect() as connection:
        rows = connection.execute(
            text("""
                SELECT fixed_block_id, user_id, title, start_datetime, end_datetime
                FROM fixed_blocks
                WHERE user_id = :user_id
                ORDER BY start_datetime
            """),
            {"user_id": current_user.user_id},
        ).mappings().all()

    return [dict(row) for row in rows]

@router.post("/fixed-blocks", status_code=201)
def create_fixed_block(
    block: FixedBlockCreate,
    current_user: CurrentUser = Depends(get_current_user),
):
    with engine.begin() as connection:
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
            {**block.model_dump(), "user_id": current_user.user_id},
        ).mappings().one()

    return dict(row)
