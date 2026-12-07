from datetime import datetime, time, timedelta
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, model_validator
from sqlalchemy import text

from auth import CurrentUser, get_current_user
from database import engine
from recurrence import expand_fixed_block_occurrences
from task_recurrence import ensure_task_occurrences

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
    planned_block_id: int = Field(gt=0)


@router.get("/schedule/planned")
def get_planned_schedule(current_user: CurrentUser = Depends(get_current_user)):
    with engine.connect() as connection:
        rows = connection.execute(
            text("""
                SELECT planned_blocks.planned_block_id,
                       planned_blocks.task_id, tasks.title, tasks.category,
                       tasks.priority, tasks.deadline,
                       CAST(
                           EXTRACT(
                               EPOCH FROM (
                                   planned_blocks.end_datetime
                                   - planned_blocks.start_datetime
                               )
                           ) / 60 AS INTEGER
                       ) AS estimated_duration_minutes,
                       planned_blocks.start_datetime,
                       planned_blocks.end_datetime,
                       planned_blocks.status
                FROM planned_blocks
                JOIN tasks ON tasks.task_id = planned_blocks.task_id
                WHERE tasks.user_id = :user_id
                  AND tasks.status != 'completed'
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


def _working_windows(
    start_datetime: datetime,
    end_datetime: datetime,
) -> list[tuple[datetime, datetime]]:
    windows = []
    current_date = start_datetime.date()
    while current_date <= end_datetime.date():
        day_start = datetime.combine(current_date, time(9))
        day_end = datetime.combine(current_date, time(21))
        window_start = max(start_datetime, day_start)
        window_end = min(end_datetime, day_end)
        if window_start < window_end:
            windows.append((window_start, window_end))
        current_date += timedelta(days=1)
    return windows


def _generate_schedule(
    tasks: list[dict[str, Any]],
    busy_blocks: list[tuple[datetime, datetime]],
    start_datetime: datetime,
    end_datetime: datetime,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    gaps = [
        gap
        for window_start, window_end in _working_windows(
            start_datetime,
            end_datetime,
        )
        for gap in _find_gaps(window_start, window_end, busy_blocks)
    ]
    scheduled = []
    unscheduled = []

    for task in sorted(
        tasks,
        key=lambda item: (item["deadline"], item["priority"], item["task_id"]),
    ):
        remaining_minutes = task["remaining_duration_minutes"]
        for index, (gap_start, gap_end) in enumerate(gaps):
            while remaining_minutes > 0:
                available_end = min(gap_end, task["deadline"])
                available_minutes = int(
                    (available_end - gap_start).total_seconds() // 60
                )
                if available_minutes <= 0:
                    break

                session_minutes = min(60, remaining_minutes, available_minutes)
                slot_end = gap_start + timedelta(minutes=session_minutes)
                scheduled.append({
                    "task_id": task["task_id"],
                    "title": task["title"],
                    "category": task["category"],
                    "priority": task["priority"],
                    "deadline": task["deadline"],
                    "estimated_duration_minutes": session_minutes,
                    "start_datetime": gap_start,
                    "end_datetime": slot_end,
                    "status": "accepted",
                })
                remaining_minutes -= session_minutes
                gap_start = slot_end
                gaps[index] = (gap_start, gap_end)

            if remaining_minutes == 0:
                break

        if remaining_minutes > 0:
            unscheduled.append({
                "task_id": task["task_id"],
                "title": task["title"],
                "deadline": task["deadline"],
                "remaining_duration_minutes": remaining_minutes,
                "reason": "Not enough available time before the deadline",
            })

    return scheduled, unscheduled


@router.post("/schedule/generate")
def generate_schedule(
    request: ScheduleRequest,
    current_user: CurrentUser = Depends(get_current_user),
):
    with engine.begin() as connection:
        ensure_task_occurrences(
            connection,
            current_user.user_id,
            request.end_datetime.date(),
        )
        task_rows = connection.execute(
            text("""
                SELECT task_id, title, category, priority, deadline,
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
                       repeat_frequency, repeat_days, repeat_until
                FROM fixed_blocks
                WHERE user_id = :user_id
            """),
            {"user_id": current_user.user_id},
        ).mappings().all()

        planned_block_rows = connection.execute(
            text("""
                SELECT planned_blocks.planned_block_id,
                       planned_blocks.task_id,
                       planned_blocks.start_datetime,
                       planned_blocks.end_datetime
                FROM planned_blocks
                JOIN tasks ON tasks.task_id = planned_blocks.task_id
                WHERE tasks.user_id = :user_id
                  AND planned_blocks.status = 'accepted'
            """),
            {"user_id": current_user.user_id},
        ).mappings().all()

        connection.execute(
            text("""
                DELETE FROM planned_blocks
                WHERE status = 'suggested'
                  AND task_id IN (
                      SELECT task_id FROM tasks WHERE user_id = :user_id
                  )
            """),
            {"user_id": current_user.user_id},
        )

        accepted_minutes: dict[int, int] = {}
        for row in planned_block_rows:
            duration_minutes = int(
                (row["end_datetime"] - row["start_datetime"]).total_seconds()
                // 60
            )
            accepted_minutes[row["task_id"]] = (
                accepted_minutes.get(row["task_id"], 0) + duration_minutes
            )

        pending_tasks = [
            {
                **dict(row),
                "remaining_duration_minutes": (
                    row["estimated_duration_minutes"]
                    - accepted_minutes.get(row["task_id"], 0)
                ),
            }
            for row in task_rows
            if row["estimated_duration_minutes"]
            > accepted_minutes.get(row["task_id"], 0)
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

        scheduled, unscheduled = _generate_schedule(
            pending_tasks,
            busy_blocks,
            request.start_datetime,
            request.end_datetime,
        )

        for suggestion in scheduled:
            row = connection.execute(
                text("""
                    INSERT INTO planned_blocks (
                        task_id, start_datetime, end_datetime, status
                    )
                    VALUES (
                        :task_id, :start_datetime, :end_datetime, 'accepted'
                    )
                    RETURNING planned_block_id
                """),
                {
                    "task_id": suggestion["task_id"],
                    "start_datetime": suggestion["start_datetime"],
                    "end_datetime": suggestion["end_datetime"],
                },
            ).mappings().one()
            suggestion["planned_block_id"] = row["planned_block_id"]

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
        plan = connection.execute(
            text("""
                SELECT planned_blocks.task_id,
                       planned_blocks.start_datetime,
                       planned_blocks.end_datetime,
                       planned_blocks.status AS plan_status,
                       tasks.deadline,
                       tasks.estimated_duration_minutes,
                       tasks.status AS task_status
                FROM planned_blocks
                JOIN tasks ON tasks.task_id = planned_blocks.task_id
                WHERE planned_blocks.planned_block_id = :planned_block_id
                  AND tasks.user_id = :user_id
                FOR UPDATE OF planned_blocks, tasks
            """),
            {
                "planned_block_id": request.planned_block_id,
                "user_id": current_user.user_id,
            },
        ).mappings().one_or_none()

        if plan is None:
            raise HTTPException(status_code=404, detail="Schedule suggestion not found")

        if plan["plan_status"] != "suggested":
            raise HTTPException(
                status_code=409,
                detail="This schedule suggestion is no longer available",
            )

        if plan["task_status"] == "completed":
            raise HTTPException(
                status_code=409,
                detail="Cannot schedule a completed task",
            )

        requested_duration = plan["end_datetime"] - plan["start_datetime"]
        if requested_duration <= timedelta(0) or requested_duration > timedelta(hours=1):
            raise HTTPException(
                status_code=422,
                detail="A task session must be between 1 minute and 60 minutes",
            )

        if plan["end_datetime"] > plan["deadline"]:
            raise HTTPException(
                status_code=422,
                detail="The scheduled slot must end by the task deadline",
            )

        accepted_minutes = int(connection.execute(
            text("""
                SELECT COALESCE(
                    SUM(EXTRACT(EPOCH FROM (end_datetime - start_datetime)) / 60),
                    0
                )
                FROM planned_blocks
                WHERE task_id = :task_id AND status = 'accepted'
            """),
            {"task_id": plan["task_id"]},
        ).scalar_one())
        if accepted_minutes + requested_duration.total_seconds() / 60 > plan[
            "estimated_duration_minutes"
        ]:
            raise HTTPException(
                status_code=409,
                detail="Accepted sessions exceed the task's estimated duration",
            )

        fixed_block_rows = connection.execute(
            text("""
                SELECT start_datetime, end_datetime,
                       repeat_frequency, repeat_days, repeat_until
                FROM fixed_blocks
                WHERE user_id = :user_id
            """),
            {"user_id": current_user.user_id},
        ).mappings().all()
        fixed_occurrences = expand_fixed_block_occurrences(
            [dict(row) for row in fixed_block_rows],
            plan["start_datetime"],
            plan["end_datetime"],
        )
        if any(
            fixed_start < plan["end_datetime"]
            and fixed_end > plan["start_datetime"]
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
                "start_datetime": plan["start_datetime"],
                "end_datetime": plan["end_datetime"],
            },
        ).scalar_one_or_none()
        if planned_block_conflict is not None:
            raise HTTPException(
                status_code=409,
                detail="The scheduled slot overlaps an accepted planned block",
            )

        row = connection.execute(
            text("""
                UPDATE planned_blocks
                SET status = 'accepted'
                WHERE planned_block_id = :planned_block_id
                  AND status = 'suggested'
                RETURNING planned_block_id, task_id, start_datetime,
                          end_datetime, status
            """),
            {
                "planned_block_id": request.planned_block_id,
            },
        ).mappings().one_or_none()

        if row is None:
            raise HTTPException(
                status_code=409,
                detail="This schedule suggestion is no longer available",
            )

    return dict(row)
