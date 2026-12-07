from collections.abc import Mapping
from datetime import date, datetime, timedelta
from typing import Any, Literal

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field, model_validator
from sqlalchemy import text
from sqlalchemy.engine import Connection

from auth import CurrentUser, get_current_user
from categories import TaskCategory
from database import engine
from task_recurrence import ensure_task_occurrences

router = APIRouter(tags=["tasks"])

TaskRepeatFrequency = Literal["none", "daily", "weekly"]


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    category: TaskCategory = "Other"
    priority: int = Field(ge=1, le=3)
    deadline: datetime
    estimated_duration_minutes: int = Field(gt=0)
    status: Literal["todo", "in_progress", "completed"] = "todo"
    repeat_frequency: TaskRepeatFrequency = "none"
    repeat_days: list[int] = Field(default_factory=list)
    repeat_until: date | None = None

    @model_validator(mode="after")
    def validate_recurrence(self) -> "TaskCreate":
        if any(day < 1 or day > 7 for day in self.repeat_days):
            raise ValueError("repeat_days must contain ISO weekdays from 1 to 7")
        if self.repeat_frequency == "weekly" and not self.repeat_days:
            raise ValueError("Choose at least one weekday for a weekly task")
        if self.repeat_frequency != "weekly" and self.repeat_days:
            raise ValueError("repeat_days are only valid for weekly tasks")
        if self.repeat_frequency == "none" and self.repeat_until is not None:
            raise ValueError("repeat_until is only valid for recurring tasks")
        if (
            self.repeat_until is not None
            and self.repeat_until < self.deadline.date()
        ):
            raise ValueError("repeat_until must be on or after the first deadline")
        return self

class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    category: TaskCategory | None = None
    priority: int | None = Field(default=None, ge=1, le=3)
    deadline: datetime | None = None
    estimated_duration_minutes: int | None = Field(default=None, gt=0)
    status: Literal["todo", "in_progress", "completed"] | None = None


TASK_SELECT = """
    SELECT tasks.task_id, tasks.user_id, tasks.title, tasks.description,
           tasks.category, tasks.priority, tasks.deadline,
           tasks.estimated_duration_minutes, tasks.status,
           tasks.task_series_id,
           COALESCE(task_series.repeat_frequency, 'none') AS repeat_frequency,
           COALESCE(task_series.repeat_days, ARRAY[]::SMALLINT[]) AS repeat_days,
           task_series.repeat_until,
           COALESCE(task_series.is_active, FALSE) AS repeat_active
    FROM tasks
    LEFT JOIN task_series
      ON task_series.task_series_id = tasks.task_series_id
"""


def _get_task_row(
    connection: Connection,
    task_id: int,
    user_id: int,
) -> Mapping[str, Any] | None:
    return connection.execute(
        text(f"""
            {TASK_SELECT}
            WHERE tasks.task_id = :task_id AND tasks.user_id = :user_id
        """),
        {"task_id": task_id, "user_id": user_id},
    ).mappings().one_or_none()


@router.get("/tasks")
def get_tasks(current_user: CurrentUser = Depends(get_current_user)):
    with engine.begin() as connection:
        ensure_task_occurrences(connection, current_user.user_id)
        rows = connection.execute(
            text("""
                SELECT tasks.task_id, tasks.user_id, tasks.title,
                       tasks.description, tasks.category, tasks.priority,
                       tasks.deadline, tasks.estimated_duration_minutes,
                       tasks.status, tasks.task_series_id,
                       COALESCE(task_series.repeat_frequency, 'none')
                           AS repeat_frequency,
                       COALESCE(
                           task_series.repeat_days,
                           ARRAY[]::SMALLINT[]
                       ) AS repeat_days,
                       task_series.repeat_until,
                       COALESCE(task_series.is_active, FALSE) AS repeat_active
                FROM tasks
                LEFT JOIN task_series
                  ON task_series.task_series_id = tasks.task_series_id
                WHERE tasks.user_id = :user_id
                ORDER BY tasks.deadline
            """),
            {"user_id": current_user.user_id},
        ).mappings().all()

    return [dict(row) for row in rows]

@router.get("/tasks/{task_id}")
def get_task(task_id: int, current_user: CurrentUser = Depends(get_current_user)):
    with engine.connect() as connection:
        row = _get_task_row(connection, task_id, current_user.user_id)

    if row is None:
        raise HTTPException(status_code=404, detail="Task not found")

    return dict(row)

@router.post("/tasks", status_code=201)
def create_task(
    task: TaskCreate,
    current_user: CurrentUser = Depends(get_current_user),
):
    with engine.begin() as connection:
        task_values = task.model_dump(
            exclude={"repeat_frequency", "repeat_days", "repeat_until"},
        )
        task_values["user_id"] = current_user.user_id

        if task.repeat_frequency == "none":
            task_id = connection.execute(
                text("""
                    INSERT INTO tasks (
                        user_id, title, description, category, priority, deadline,
                        estimated_duration_minutes, status
                    )
                    VALUES (
                        :user_id, :title, :description, :category, :priority,
                        :deadline, :estimated_duration_minutes, :status
                    )
                    RETURNING task_id
                """),
                task_values,
            ).scalar_one()
        else:
            first_date = task.deadline.date()
            generated_through = max(first_date, date.today())
            series_id = connection.execute(
                text("""
                    INSERT INTO task_series (
                        user_id, title, description, category, priority,
                        estimated_duration_minutes, repeat_frequency, repeat_days,
                        starts_at, repeat_until, generated_through
                    )
                    VALUES (
                        :user_id, :title, :description, :category, :priority,
                        :estimated_duration_minutes, :repeat_frequency,
                        CAST(:repeat_days AS SMALLINT[]), :deadline, :repeat_until,
                        :generated_through
                    )
                    RETURNING task_series_id
                """),
                {
                    **task_values,
                    "repeat_frequency": task.repeat_frequency,
                    "repeat_days": task.repeat_days,
                    "repeat_until": task.repeat_until,
                    "generated_through": generated_through,
                },
            ).scalar_one()
            task_id = connection.execute(
                text("""
                    INSERT INTO tasks (
                        user_id, title, description, category, priority, deadline,
                        estimated_duration_minutes, status, task_series_id,
                        occurrence_date
                    )
                    VALUES (
                        :user_id, :title, :description, :category, :priority,
                        :deadline, :estimated_duration_minutes, :status,
                        :task_series_id, :occurrence_date
                    )
                    RETURNING task_id
                """),
                {
                    **task_values,
                    "task_series_id": series_id,
                    "occurrence_date": first_date,
                },
            ).scalar_one()
            ensure_task_occurrences(
                connection,
                current_user.user_id,
                generated_through + timedelta(days=60),
            )

        row = _get_task_row(connection, task_id, current_user.user_id)

    if row is None:
        raise HTTPException(status_code=500, detail="Could not load the created task")

    return dict(row)

@router.patch("/tasks/{task_id}")
def update_task(
    task_id: int,
    task: TaskUpdate,
    current_user: CurrentUser = Depends(get_current_user),
):
    updates = task.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(
            status_code=422,
            detail="Provide at least one field to update",
        )

    null_fields = [
        field for field, value in updates.items()
        if value is None and field != "description"
    ]
    if null_fields:
        raise HTTPException(
            status_code=422,
            detail=f"These fields cannot be null: {', '.join(null_fields)}",
        )

    assignments = ", ".join(f"{field} = :{field}" for field in updates)
    parameters = {**updates, "task_id": task_id, "user_id": current_user.user_id}

    with engine.begin() as connection:
        updated_task_id = connection.execute(
            text(f"""
                UPDATE tasks
                SET {assignments}
                WHERE task_id = :task_id AND user_id = :user_id
                RETURNING task_id
            """),
            parameters,
        ).scalar_one_or_none()

        if updated_task_id is None:
            raise HTTPException(status_code=404, detail="Task not found")

        row = _get_task_row(connection, task_id, current_user.user_id)

    if row is None:
        raise HTTPException(status_code=404, detail="Task not found")

    return dict(row)

@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(
    task_id: int,
    current_user: CurrentUser = Depends(get_current_user),
) -> Response:
    with engine.begin() as connection:
        task_row = connection.execute(
            text("""
                SELECT task_series_id, occurrence_date
                FROM tasks
                WHERE task_id = :task_id AND user_id = :user_id
                FOR UPDATE
            """),
            {"task_id": task_id, "user_id": current_user.user_id},
        ).mappings().one_or_none()
        if task_row is None:
            raise HTTPException(status_code=404, detail="Task not found")

        if (
            task_row["task_series_id"] is not None
            and task_row["occurrence_date"] is not None
        ):
            connection.execute(
                text("""
                    INSERT INTO task_series_skipped_occurrences (
                        task_series_id, occurrence_date
                    )
                    VALUES (:task_series_id, :occurrence_date)
                    ON CONFLICT DO NOTHING
                """),
                {
                    "task_series_id": task_row["task_series_id"],
                    "occurrence_date": task_row["occurrence_date"],
                },
            )

        deleted_task_id = connection.execute(
            text("""
                DELETE FROM tasks
                WHERE task_id = :task_id AND user_id = :user_id
                RETURNING task_id
            """),
            {"task_id": task_id, "user_id": current_user.user_id},
        ).scalar_one_or_none()

    if deleted_task_id is None:
        raise HTTPException(status_code=404, detail="Task not found")

    return Response(status_code=204)


@router.post("/task-series/{task_series_id}/stop")
def stop_task_series(
    task_series_id: int,
    current_user: CurrentUser = Depends(get_current_user),
):
    with engine.begin() as connection:
        stopped_series_id = connection.execute(
            text("""
                UPDATE task_series
                SET is_active = FALSE
                WHERE task_series_id = :task_series_id
                  AND user_id = :user_id
                RETURNING task_series_id
            """),
            {
                "task_series_id": task_series_id,
                "user_id": current_user.user_id,
            },
        ).scalar_one_or_none()
        if stopped_series_id is None:
            raise HTTPException(status_code=404, detail="Repeating task not found")

        removed_task_ids = connection.execute(
            text("""
                DELETE FROM tasks
                WHERE task_series_id = :task_series_id
                  AND occurrence_date > :today
                  AND status != 'completed'
                RETURNING task_id
            """),
            {
                "task_series_id": task_series_id,
                "today": date.today(),
            },
        ).scalars().all()

    return {
        "task_series_id": stopped_series_id,
        "removed_task_ids": removed_task_ids,
    }
