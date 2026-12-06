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
