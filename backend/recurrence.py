from datetime import date, datetime, timedelta
from typing import Any


def expand_fixed_block_occurrences(
    fixed_blocks: list[dict[str, Any]],
    window_start: datetime,
    window_end: datetime,
) -> list[tuple[datetime, datetime]]:
    occurrences = []

    for block in fixed_blocks:
        start = block["start_datetime"]
        end = block["end_datetime"]
        frequency = block.get("repeat_frequency", "none")
        repeat_days = block.get("repeat_days", [])
        repeat_until = block.get("repeat_until")
        if isinstance(repeat_until, datetime):
            repeat_until = repeat_until.date()
        if repeat_until is not None and not isinstance(repeat_until, date):
            raise TypeError("repeat_until must be a date or None")

        duration = end - start
        if frequency != "none" and end.date() != start.date():
            end_on_start_date = datetime.combine(start.date(), end.time())
            duration = end_on_start_date - start
            if duration <= timedelta(0):
                duration += timedelta(days=1)
        if frequency == "none":
            candidates = [start]
        elif frequency == "weekly":
            days_to_window = max(
                0,
                (window_start.date() - start.date()).days,
            )
            candidate = start + timedelta(days=days_to_window)
            candidates = []
            while candidate < window_end:
                if repeat_until is not None and candidate.date() > repeat_until:
                    break
                if candidate.isoweekday() in repeat_days:
                    candidates.append(candidate)
                candidate += timedelta(days=1)
        else:
            days_to_window = max(0, (window_start.date() - start.date()).days)
            candidate = start + timedelta(days=days_to_window)
            candidates = []
            while candidate < window_end:
                if repeat_until is not None and candidate.date() > repeat_until:
                    break
                candidates.append(candidate)
                candidate += timedelta(days=1)

        for occurrence_start in candidates:
            occurrence_end = occurrence_start + duration
            if occurrence_start < window_end and occurrence_end > window_start:
                occurrences.append((occurrence_start, occurrence_end))

    return sorted(occurrences)


def expand_task_occurrence_dates(
    start_date: date,
    frequency: str,
    repeat_days: list[int],
    repeat_until: date | None,
    from_date: date,
    through_date: date,
) -> list[date]:
    if frequency not in {"daily", "weekly"}:
        raise ValueError("frequency must be daily or weekly")

    occurrence_date = max(start_date, from_date)
    last_date = min(through_date, repeat_until) if repeat_until else through_date
    dates = []
    while occurrence_date <= last_date:
        if frequency == "daily" or occurrence_date.isoweekday() in repeat_days:
            dates.append(occurrence_date)
        occurrence_date += timedelta(days=1)

    return dates
