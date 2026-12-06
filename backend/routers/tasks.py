from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field
from sqlalchemy import text

from auth import CurrentUser, get_current_user
from database import engine

router = APIRouter(tags=["tasks"])
TaskCategory = Literal["School", "Work", "Personal", "Health", "Other"]

class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    category: TaskCategory = "Other"
    priority: int = Field(ge=1, le=3)
    deadline: datetime
    estimated_duration_minutes: int = Field(gt=0)
    status: Literal["todo", "in_progress", "completed"] = "todo"

class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    category: TaskCategory | None = None
    priority: int | None = Field(default=None, ge=1, le=3)
    deadline: datetime | None = None
    estimated_duration_minutes: int | None = Field(default=None, gt=0)
    status: Literal["todo", "in_progress", "completed"] | None = None

@router.get("/tasks")
def get_tasks(current_user: CurrentUser = Depends(get_current_user)):
    with engine.connect() as connection:
        rows = connection.execute(
            text("""
                SELECT task_id, user_id, title, description, category, priority, deadline,
                       estimated_duration_minutes, status
                FROM tasks
                WHERE user_id = :user_id
                ORDER BY deadline
            """),
            {"user_id": current_user.user_id},
        ).mappings().all()

    return [dict(row) for row in rows]

@router.get("/tasks/{task_id}")
def get_task(task_id: int, current_user: CurrentUser = Depends(get_current_user)):
    with engine.connect() as connection:
        row = connection.execute(
            text("""
                SELECT task_id, user_id, title, description, category, priority, deadline,
                       estimated_duration_minutes, status
                FROM tasks
                WHERE task_id = :task_id AND user_id = :user_id
            """),
            {"task_id": task_id, "user_id": current_user.user_id},
        ).mappings().one_or_none()

    if row is None:
        raise HTTPException(status_code=404, detail="Task not found")

    return dict(row)

@router.post("/tasks", status_code=201)
def create_task(
    task: TaskCreate,
    current_user: CurrentUser = Depends(get_current_user),
):
    with engine.begin() as connection:
        row = connection.execute(
            text("""
                INSERT INTO tasks (
                    user_id, title, description, category, priority, deadline,
                    estimated_duration_minutes, status
                )
                VALUES (
                    :user_id, :title, :description, :category, :priority, :deadline,
                    :estimated_duration_minutes, :status
                )
                RETURNING task_id, user_id, title, description, priority,
                          category, deadline, estimated_duration_minutes, status
            """),
            {**task.model_dump(), "user_id": current_user.user_id},
        ).mappings().one()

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
        row = connection.execute(
            text(f"""
                UPDATE tasks
                SET {assignments}
                WHERE task_id = :task_id AND user_id = :user_id
                RETURNING task_id, user_id, title, description, category, priority,
                          deadline, estimated_duration_minutes, status
            """),
            parameters,
        ).mappings().one_or_none()

    if row is None:
        raise HTTPException(status_code=404, detail="Task not found")

    return dict(row)

@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(
    task_id: int,
    current_user: CurrentUser = Depends(get_current_user),
) -> Response:
    with engine.begin() as connection:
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
