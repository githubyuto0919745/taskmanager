import unittest
from datetime import date, datetime

from pydantic import ValidationError

from recurrence import expand_task_occurrence_dates
from routers.tasks import TaskCreate


class TaskOccurrenceTests(unittest.TestCase):
    def test_daily_occurrences_include_the_repeat_end_date(self):
        self.assertEqual(
            expand_task_occurrence_dates(
                start_date=date(2026, 12, 7),
                frequency="daily",
                repeat_days=[],
                repeat_until=date(2026, 12, 10),
                from_date=date(2026, 12, 8),
                through_date=date(2026, 12, 12),
            ),
            [
                date(2026, 12, 8),
                date(2026, 12, 9),
                date(2026, 12, 10),
            ],
        )

    def test_weekly_occurrences_use_selected_weekdays(self):
        self.assertEqual(
            expand_task_occurrence_dates(
                start_date=date(2026, 12, 7),
                frequency="weekly",
                repeat_days=[1, 3],
                repeat_until=None,
                from_date=date(2026, 12, 8),
                through_date=date(2026, 12, 16),
            ),
            [
                date(2026, 12, 9),
                date(2026, 12, 14),
                date(2026, 12, 16),
            ],
        )

    def test_weekly_task_requires_at_least_one_day(self):
        with self.assertRaises(ValidationError):
            TaskCreate(
                title="Study",
                priority=2,
                deadline=datetime(2026, 12, 7, 17),
                estimated_duration_minutes=30,
                repeat_frequency="weekly",
            )

    def test_repeat_end_cannot_precede_first_deadline(self):
        with self.assertRaises(ValidationError):
            TaskCreate(
                title="Study",
                priority=2,
                deadline=datetime(2026, 12, 7, 17),
                estimated_duration_minutes=30,
                repeat_frequency="daily",
                repeat_until=date(2026, 12, 6),
            )


if __name__ == "__main__":
    unittest.main()
