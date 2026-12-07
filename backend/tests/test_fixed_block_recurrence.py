import unittest
from datetime import date, datetime

from pydantic import ValidationError

from recurrence import expand_fixed_block_occurrences
from routers.fixed_blocks import FixedBlockCreate


class FixedBlockRecurrenceTests(unittest.TestCase):
    def test_one_time_block_only_appears_in_its_window(self):
        block = {
            "start_datetime": datetime(2026, 12, 7, 9),
            "end_datetime": datetime(2026, 12, 7, 10),
            "repeat_frequency": "none",
            "repeat_days": [],
            "repeat_until": None,
        }

        self.assertEqual(
            expand_fixed_block_occurrences(
                [block],
                datetime(2026, 12, 7),
                datetime(2026, 12, 8),
            ),
            [(datetime(2026, 12, 7, 9), datetime(2026, 12, 7, 10))],
        )
        self.assertEqual(
            expand_fixed_block_occurrences(
                [block],
                datetime(2026, 12, 8),
                datetime(2026, 12, 9),
            ),
            [],
        )

    def test_daily_repeats_until_end_date_inclusively(self):
        block = {
            "start_datetime": datetime(2026, 12, 1, 9),
            "end_datetime": datetime(2026, 12, 1, 10),
            "repeat_frequency": "daily",
            "repeat_days": [],
            "repeat_until": date(2026, 12, 3),
        }

        self.assertEqual(
            expand_fixed_block_occurrences(
                [block],
                datetime(2026, 12, 2),
                datetime(2026, 12, 5),
            ),
            [
                (datetime(2026, 12, 2, 9), datetime(2026, 12, 2, 10)),
                (datetime(2026, 12, 3, 9), datetime(2026, 12, 3, 10)),
            ],
        )

    def test_repeating_block_uses_clock_duration_when_saved_end_date_spans_days(self):
        block = {
            "start_datetime": datetime(2026, 12, 7, 17),
            "end_datetime": datetime(2026, 12, 31, 18, 30),
            "repeat_frequency": "daily",
            "repeat_days": [],
            "repeat_until": date(2027, 1, 27),
        }

        self.assertEqual(
            expand_fixed_block_occurrences(
                [block],
                datetime(2026, 12, 8),
                datetime(2026, 12, 9),
            ),
            [(datetime(2026, 12, 8, 17), datetime(2026, 12, 8, 18, 30))],
        )

    def test_weekly_repeats_same_weekday(self):
        block = {
            "start_datetime": datetime(2026, 12, 7, 9),
            "end_datetime": datetime(2026, 12, 7, 10),
            "repeat_frequency": "weekly",
            "repeat_days": [1],
            "repeat_until": None,
        }

        self.assertEqual(
            expand_fixed_block_occurrences(
                [block],
                datetime(2026, 12, 20),
                datetime(2026, 12, 28),
            ),
            [
                (datetime(2026, 12, 21, 9), datetime(2026, 12, 21, 10)),
            ],
        )

    def test_weekly_can_repeat_on_multiple_selected_days(self):
        block = {
            "start_datetime": datetime(2026, 12, 7, 9),
            "end_datetime": datetime(2026, 12, 7, 10),
            "repeat_frequency": "weekly",
            "repeat_days": [1, 3],
            "repeat_until": None,
        }

        self.assertEqual(
            expand_fixed_block_occurrences(
                [block],
                datetime(2026, 12, 7),
                datetime(2026, 12, 14),
            ),
            [
                (datetime(2026, 12, 7, 9), datetime(2026, 12, 7, 10)),
                (datetime(2026, 12, 9, 9), datetime(2026, 12, 9, 10)),
            ],
        )

    def test_weekly_repeat_until_is_inclusive(self):
        block = {
            "start_datetime": datetime(2026, 12, 7, 9),
            "end_datetime": datetime(2026, 12, 7, 10),
            "repeat_frequency": "weekly",
            "repeat_days": [1, 3],
            "repeat_until": date(2026, 12, 9),
        }

        self.assertEqual(
            expand_fixed_block_occurrences(
                [block],
                datetime(2026, 12, 7),
                datetime(2026, 12, 15),
            ),
            [
                (datetime(2026, 12, 7, 9), datetime(2026, 12, 7, 10)),
                (datetime(2026, 12, 9, 9), datetime(2026, 12, 9, 10)),
            ],
        )

    def test_rejects_repeat_until_before_start_date(self):
        with self.assertRaises(ValidationError):
            FixedBlockCreate(
                title="Class",
                start_datetime=datetime(2026, 12, 7, 9),
                end_datetime=datetime(2026, 12, 7, 10),
                repeat_frequency="weekly",
                repeat_days=[1],
                repeat_until=date(2026, 12, 6),
            )

    def test_repeating_block_must_start_and_end_on_the_same_date(self):
        for frequency, repeat_days in (("daily", []), ("weekly", [1])):
            with self.subTest(frequency=frequency):
                with self.assertRaises(ValidationError):
                    FixedBlockCreate(
                        title="Workout",
                        start_datetime=datetime(2026, 12, 7, 17),
                        end_datetime=datetime(2026, 12, 8, 18, 30),
                        repeat_frequency=frequency,
                        repeat_days=repeat_days,
                    )

    def test_one_time_block_can_span_multiple_dates(self):
        block = FixedBlockCreate(
            title="Trip",
            start_datetime=datetime(2026, 12, 7, 17),
            end_datetime=datetime(2026, 12, 8, 18, 30),
        )

        self.assertEqual(block.end_datetime.date(), date(2026, 12, 8))

    def test_weekly_requires_at_least_one_day(self):
        with self.assertRaises(ValidationError):
            FixedBlockCreate(
                title="Class",
                start_datetime=datetime(2026, 12, 7, 9),
                end_datetime=datetime(2026, 12, 7, 10),
                repeat_frequency="weekly",
            )

    def test_repeat_days_are_only_allowed_for_weekly(self):
        with self.assertRaises(ValidationError):
            FixedBlockCreate(
                title="Class",
                start_datetime=datetime(2026, 12, 7, 9),
                end_datetime=datetime(2026, 12, 7, 10),
                repeat_frequency="daily",
                repeat_days=[1],
            )

    def test_rejects_repeat_until_for_one_time_block(self):
        with self.assertRaises(ValidationError):
            FixedBlockCreate(
                title="Appointment",
                start_datetime=datetime(2026, 12, 7, 9),
                end_datetime=datetime(2026, 12, 7, 10),
                repeat_until=date(2026, 12, 10),
            )


if __name__ == "__main__":
    unittest.main()
