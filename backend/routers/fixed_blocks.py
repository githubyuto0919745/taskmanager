from datetime import date, datetime
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field, model_validator
from sqlalchemy import text

from auth import CurrentUser, get_current_user
from categories import TaskCategory
from database import engine

router = APIRouter(tags=["fixed blocks"])


class FixedBlockCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    category: TaskCategory = "Other"
    start_datetime: datetime
    end_datetime: datetime
    repeat_frequency: Literal["none", "daily", "weekly"] = "none"
    repeat_days: list[int] = Field(default_factory=list)
    repeat_until: date | None = None

    @model_validator(mode="after")
    def validate_time_range(self) -> "FixedBlockCreate":
        if self.end_datetime <= self.start_datetime:
            raise ValueError("end_datetime must be after start_datetime")
        if (
            self.repeat_frequency != "none"
            and self.end_datetime.date() != self.start_datetime.date()
        ):
            raise ValueError(
                "repeating schedules must start and end on the same date"
            )
        if self.repeat_frequency == "none" and self.repeat_until is not None:
            raise ValueError("repeat_until requires a repeating schedule")
        if self.repeat_frequency == "weekly" and not self.repeat_days:
            raise ValueError("weekly schedules require at least one repeat day")
        if self.repeat_frequency != "weekly" and self.repeat_days:
            raise ValueError("repeat_days can only be used with weekly schedules")
        if any(day < 1 or day > 7 for day in self.repeat_days):
            raise ValueError("repeat_days must contain ISO weekdays from 1 to 7")
        if len(set(self.repeat_days)) != len(self.repeat_days):
            raise ValueError("repeat_days cannot contain duplicate weekdays")
        if (
            self.repeat_until is not None
            and self.repeat_until < self.start_datetime.date()
        ):
            raise ValueError("repeat_until cannot be before the start date")
        return self


@router.get("/fixed-blocks")
def get_fixed_blocks(current_user: CurrentUser = Depends(get_current_user)):
    with engine.connect() as connection:
        rows = connection.execute(
            text("""
                SELECT fixed_block_id, user_id, title, category, start_datetime,
                       end_datetime, repeat_frequency, repeat_days, repeat_until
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
                    user_id, title, category, start_datetime, end_datetime,
                    repeat_frequency, repeat_days, repeat_until
                )
                VALUES (
                    :user_id, :title, :category, :start_datetime, :end_datetime,
                    :repeat_frequency, :repeat_days, :repeat_until
                )
                RETURNING fixed_block_id, user_id, title, category,
                          start_datetime, end_datetime, repeat_frequency,
                          repeat_days, repeat_until
            """),
            {**block.model_dump(), "user_id": current_user.user_id},
        ).mappings().one()

    return dict(row)


@router.put("/fixed-blocks/{fixed_block_id}")
def update_fixed_block(
    fixed_block_id: int,
    block: FixedBlockCreate,
    current_user: CurrentUser = Depends(get_current_user),
):
    with engine.begin() as connection:
        row = connection.execute(
            text("""
                UPDATE fixed_blocks
                SET title = :title,
                    category = :category,
                    start_datetime = :start_datetime,
                    end_datetime = :end_datetime,
                    repeat_frequency = :repeat_frequency,
                    repeat_days = :repeat_days,
                    repeat_until = :repeat_until
                WHERE fixed_block_id = :fixed_block_id AND user_id = :user_id
                RETURNING fixed_block_id, user_id, title, category,
                          start_datetime, end_datetime, repeat_frequency,
                          repeat_days, repeat_until
            """),
            {
                **block.model_dump(),
                "fixed_block_id": fixed_block_id,
                "user_id": current_user.user_id,
            },
        ).mappings().one_or_none()

    if row is None:
        raise HTTPException(status_code=404, detail="Fixed schedule not found")

    return dict(row)


@router.delete("/fixed-blocks/{fixed_block_id}", status_code=204)
def delete_fixed_block(
    fixed_block_id: int,
    current_user: CurrentUser = Depends(get_current_user),
) -> Response:
    with engine.begin() as connection:
        deleted_block_id = connection.execute(
            text("""
                DELETE FROM fixed_blocks
                WHERE fixed_block_id = :fixed_block_id AND user_id = :user_id
                RETURNING fixed_block_id
            """),
            {
                "fixed_block_id": fixed_block_id,
                "user_id": current_user.user_id,
            },
        ).scalar_one_or_none()

    if deleted_block_id is None:
        raise HTTPException(status_code=404, detail="Fixed schedule not found")

    return Response(status_code=204)
