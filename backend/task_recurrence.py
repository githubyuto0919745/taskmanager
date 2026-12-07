from datetime import date, datetime, timedelta

from sqlalchemy import text
from sqlalchemy.engine import Connection

from recurrence import expand_task_occurrence_dates

TASK_OCCURRENCE_HORIZON_DAYS = 60
MAX_TASK_OCCURRENCE_HORIZON_DAYS = 365


def ensure_task_occurrences(
    connection: Connection,
    user_id: int,
    requested_through: date | None = None,
) -> None:
    today = date.today()
    target_through = max(
        requested_through or today,
        today + timedelta(days=TASK_OCCURRENCE_HORIZON_DAYS),
    )
    target_through = min(
        target_through,
        today + timedelta(days=MAX_TASK_OCCURRENCE_HORIZON_DAYS),
    )
    series_rows = connection.execute(
        text("""
            SELECT task_series_id, title, description, category, priority,
                   estimated_duration_minutes, repeat_frequency, repeat_days,
                   starts_at, repeat_until, generated_through
            FROM task_series
            WHERE user_id = :user_id AND is_active = TRUE
            FOR UPDATE
        """),
        {"user_id": user_id},
    ).mappings().all()

    for series in series_rows:
        series_through = (
            min(target_through, series["repeat_until"])
            if series["repeat_until"]
            else target_through
        )
        if series_through <= series["generated_through"]:
            continue

        occurrence_dates = expand_task_occurrence_dates(
            start_date=series["starts_at"].date(),
            frequency=series["repeat_frequency"],
            repeat_days=list(series["repeat_days"]),
            repeat_until=series["repeat_until"],
            from_date=max(
                series["generated_through"] + timedelta(days=1),
                today,
            ),
            through_date=series_through,
        )
        for occurrence_date in occurrence_dates:
            connection.execute(
                text("""
                    INSERT INTO tasks (
                        user_id, title, description, category, priority,
                        deadline, estimated_duration_minutes, status,
                        task_series_id, occurrence_date
                    )
                    SELECT
                        :user_id, :title, :description, :category, :priority,
                        :deadline, :estimated_duration_minutes, 'todo',
                        :task_series_id, :occurrence_date
                    WHERE NOT EXISTS (
                        SELECT 1
                        FROM task_series_skipped_occurrences
                        WHERE task_series_id = :task_series_id
                          AND occurrence_date = :occurrence_date
                    )
                    ON CONFLICT DO NOTHING
                """),
                {
                    "user_id": user_id,
                    "title": series["title"],
                    "description": series["description"],
                    "category": series["category"],
                    "priority": series["priority"],
                    "deadline": datetime.combine(
                        occurrence_date,
                        series["starts_at"].time(),
                    ),
                    "estimated_duration_minutes": (
                        series["estimated_duration_minutes"]
                    ),
                    "task_series_id": series["task_series_id"],
                    "occurrence_date": occurrence_date,
                },
            )

        connection.execute(
            text("""
                UPDATE task_series
                SET generated_through = :generated_through
                WHERE task_series_id = :task_series_id
            """),
            {
                "generated_through": series_through,
                "task_series_id": series["task_series_id"],
            },
        )
