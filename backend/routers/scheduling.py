from datetime import datetime, timedelta
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, model_validator
from sqlalchemy import text

from auth import CurrentUser, get_current_user
from database import engine
from recurrence import expand_fixed_block_occurrences

router = APIRouter(tags=["scheduling"])


class ScheduleRequest(BaseModel):
    start_datetime: datetime
    end_datetime: datetime

    @model_validator(mode="after")
    def validate_time_range(self) -> "ScheduleRequest":
        if self.end_datetime <= self.start_datetime:
            raise ValueError("end_datetime must be after start_datetime")
        return self


class ScheduleAcceptRequest(BaseModel):
    task_id: int = Field(gt=0)
    start_datetime: datetime
    end_datetime: datetime

    @model_validator(mode="after")
    def validate_time_range(self) -> "ScheduleAcceptRequest":
        if self.end_datetime <= self.start_datetime:
            raise ValueError("end_datetime must be after start_datetime")
        return self


@router.get("/schedule/planned")
def get_planned_schedule(current_user: CurrentUser = Depends(get_current_user)):
    with engine.connect() as connection:
        rows = connection.execute(
            text("""
                SELECT planned_blocks.planned_block_id,
                       planned_blocks.task_id,
                       tasks.title,
                       planned_blocks.start_datetime,
                       planned_blocks.end_datetime,
                       planned_blocks.status
                FROM planned_blocks
                JOIN tasks ON tasks.task_id = planned_blocks.task_id
                WHERE tasks.user_id = :user_id
                  AND planned_blocks.status = 'accepted'
                ORDER BY planned_blocks.start_datetime
            """),
            {"user_id": current_user.user_id},
        ).mappings().all()

    return [dict(row) for row in rows]


def _find_gaps(
    start_datetime: datetime,
    end_datetime: datetime,
    busy_blocks: list[tuple[datetime, datetime]],
) -> list[tuple[datetime, datetime]]:
    overlapping_blocks = sorted(
        (
            max(block_start, start_datetime),
            min(block_end, end_datetime),
        )
        for block_start, block_end in busy_blocks
        if block_start < end_datetime and block_end > start_datetime
    )

    gaps = []
    cursor = start_datetime
    for block_start, block_end in overlapping_blocks:
        if block_start > cursor:
            gaps.append((cursor, block_start))
        cursor = max(cursor, block_end)

    if cursor < end_datetime:
        gaps.append((cursor, end_datetime))

    return gaps


def _generate_suggestions(
    tasks: list[dict[str, Any]],
    busy_blocks: list[tuple[datetime, datetime]],
    start_datetime: datetime,
    end_datetime: datetime,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    gaps = _find_gaps(start_datetime, end_datetime, busy_blocks)
    scheduled = []
    unscheduled = []

    for task in sorted(
        tasks,
        key=lambda item: (item["deadline"], item["priority"], item["task_id"]),
    ):
        duration = timedelta(minutes=task["estimated_duration_minutes"])
        for index, (gap_start, gap_end) in enumerate(gaps):
            slot_end = gap_start + duration
            if slot_end <= gap_end and slot_end <= task["deadline"]:
                scheduled.append({
                    "task_id": task["task_id"],
                    "title": task["title"],
                    "priority": task["priority"],
                    "deadline": task["deadline"],
                    "estimated_duration_minutes": task["estimated_duration_minutes"],
                    "start_datetime": gap_start,
                    "end_datetime": slot_end,
                })
                gaps[index] = (slot_end, gap_end)
                break
        else:
            unscheduled.append({
                "task_id": task["task_id"],
                "title": task["title"],
                "deadline": task["deadline"],
                "reason": "No available gap long enough before the deadline",
            })

    return scheduled, unscheduled


@router.post("/schedule/generate")
def generate_schedule(
    request: ScheduleRequest,
    current_user: CurrentUser = Depends(get_current_user),
):
    with engine.connect() as connection:
        task_rows = connection.execute(
            text("""
                SELECT task_id, title, priority, deadline,
                       estimated_duration_minutes
                FROM tasks
                WHERE user_id = :user_id AND status != 'completed'
                ORDER BY deadline ASC, priority ASC, task_id ASC
            """),
            {"user_id": current_user.user_id},
        ).mappings().all()

        fixed_block_rows = connection.execute(
            text("""
                SELECT start_datetime, end_datetime,
                       repeat_frequency, repeat_until
                FROM fixed_blocks
                WHERE user_id = :user_id
            """),
            {"user_id": current_user.user_id},
        ).mappings().all()

        planned_block_rows = connection.execute(
            text("""
                SELECT planned_blocks.task_id,
                       planned_blocks.start_datetime,
                       planned_blocks.end_datetime
                FROM planned_blocks
                JOIN tasks ON tasks.task_id = planned_blocks.task_id
                WHERE tasks.user_id = :user_id
                  AND planned_blocks.status = 'accepted'
            """),
            {"user_id": current_user.user_id},
        ).mappings().all()

    accepted_task_ids = {row["task_id"] for row in planned_block_rows}
    pending_tasks = [
        dict(row)
        for row in task_rows
        if row["task_id"] not in accepted_task_ids
    ]
    busy_blocks = expand_fixed_block_occurrences(
        [dict(row) for row in fixed_block_rows],
        request.start_datetime,
        request.end_datetime,
    )
    busy_blocks.extend(
        (row["start_datetime"], row["end_datetime"])
        for row in planned_block_rows
    )

    scheduled, unscheduled = _generate_suggestions(
        pending_tasks,
        busy_blocks,
        request.start_datetime,
        request.end_datetime,
    )

    return {
        "scheduled": scheduled,
        "unscheduled": unscheduled,
    }


@router.post("/schedule/accept", status_code=201)
def accept_schedule(
    request: ScheduleAcceptRequest,
    current_user: CurrentUser = Depends(get_current_user),
):
    with engine.begin() as connection:
        task = connection.execute(
            text("""
                SELECT deadline, estimated_duration_minutes, status
                FROM tasks
                WHERE task_id = :task_id AND user_id = :user_id
                FOR UPDATE
            """),
            {"task_id": request.task_id, "user_id": current_user.user_id},
        ).mappings().one_or_none()

        if task is None:
            raise HTTPException(status_code=404, detail="Task not found")

        if task["status"] == "completed":
            raise HTTPException(
                status_code=409,
                detail="Cannot schedule a completed task",
            )

        requested_duration = request.end_datetime - request.start_datetime
        task_duration = timedelta(minutes=task["estimated_duration_minutes"])
        if requested_duration != task_duration:
            raise HTTPException(
                status_code=422,
                detail="The scheduled slot must match the task's estimated duration",
            )

        if request.end_datetime > task["deadline"]:
            raise HTTPException(
                status_code=422,
                detail="The scheduled slot must end by the task deadline",
            )

        existing_plan = connection.execute(
            text("""
                SELECT planned_block_id
                FROM planned_blocks
                WHERE task_id = :task_id
            """),
            {"task_id": request.task_id},
        ).scalar_one_or_none()
        if existing_plan is not None:
            raise HTTPException(
                status_code=409,
                detail="Task already has a planned block",
            )

        fixed_block_rows = connection.execute(
            text("""
                SELECT start_datetime, end_datetime,
                       repeat_frequency, repeat_until
                FROM fixed_blocks
                WHERE user_id = :user_id
            """),
            {"user_id": current_user.user_id},
        ).mappings().all()
        fixed_occurrences = expand_fixed_block_occurrences(
            [dict(row) for row in fixed_block_rows],
            request.start_datetime,
            request.end_datetime,
        )
        if any(
            fixed_start < request.end_datetime
            and fixed_end > request.start_datetime
            for fixed_start, fixed_end in fixed_occurrences
        ):
            raise HTTPException(
                status_code=409,
                detail="The scheduled slot overlaps a fixed block",
            )

        planned_block_conflict = connection.execute(
            text("""
                SELECT planned_blocks.planned_block_id
                FROM planned_blocks
                JOIN tasks ON tasks.task_id = planned_blocks.task_id
                WHERE tasks.user_id = :user_id
                  AND planned_blocks.status = 'accepted'
                  AND planned_blocks.start_datetime < :end_datetime
                  AND planned_blocks.end_datetime > :start_datetime
                LIMIT 1
            """),
            {
                "user_id": current_user.user_id,
                "start_datetime": request.start_datetime,
                "end_datetime": request.end_datetime,
            },
        ).scalar_one_or_none()
        if planned_block_conflict is not None:
            raise HTTPException(
                status_code=409,
                detail="The scheduled slot overlaps an accepted planned block",
            )

        row = connection.execute(
            text("""
                INSERT INTO planned_blocks (
                    task_id, start_datetime, end_datetime, status
                )
                VALUES (
                    :task_id, :start_datetime, :end_datetime, 'accepted'
                )
                RETURNING planned_block_id, task_id, start_datetime,
                          end_datetime, status
            """),
            {
                "task_id": request.task_id,
                "start_datetime": request.start_datetime,
                "end_datetime": request.end_datetime,
            },
        ).mappings().one()

    return dict(row)
