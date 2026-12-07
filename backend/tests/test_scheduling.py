import unittest
from datetime import datetime

from routers.scheduling import _generate_schedule, _working_windows


class SchedulingSessionTests(unittest.TestCase):
    def test_working_windows_are_limited_to_nine_to_nine(self):
        self.assertEqual(
            _working_windows(
                datetime(2026, 12, 7, 7),
                datetime(2026, 12, 7, 23),
            ),
            [(datetime(2026, 12, 7, 9), datetime(2026, 12, 7, 21))],
        )

    def test_long_task_is_split_into_sessions_of_at_most_sixty_minutes(self):
        task = {
            "task_id": 1,
            "title": "Project",
            "category": None,
            "priority": 2,
            "deadline": datetime(2026, 12, 7, 12),
            "remaining_duration_minutes": 150,
        }

        scheduled, unscheduled = _generate_schedule(
            [task],
            [],
            datetime(2026, 12, 7, 9),
            datetime(2026, 12, 7, 12),
        )

        self.assertEqual(
            [
                (block["start_datetime"], block["end_datetime"])
                for block in scheduled
            ],
            [
                (datetime(2026, 12, 7, 9), datetime(2026, 12, 7, 10)),
                (datetime(2026, 12, 7, 10), datetime(2026, 12, 7, 11)),
                (datetime(2026, 12, 7, 11), datetime(2026, 12, 7, 11, 30)),
            ],
        )
        self.assertTrue(all(block["status"] == "accepted" for block in scheduled))
        self.assertEqual(unscheduled, [])

    def test_sessions_avoid_busy_time_and_report_remaining_minutes(self):
        task = {
            "task_id": 2,
            "title": "Study",
            "category": None,
            "priority": 1,
            "deadline": datetime(2026, 12, 7, 11),
            "remaining_duration_minutes": 120,
        }

        scheduled, unscheduled = _generate_schedule(
            [task],
            [(datetime(2026, 12, 7, 9), datetime(2026, 12, 7, 9, 30))],
            datetime(2026, 12, 7, 9),
            datetime(2026, 12, 7, 11),
        )

        self.assertEqual(
            [
                (block["start_datetime"], block["end_datetime"])
                for block in scheduled
            ],
            [
                (datetime(2026, 12, 7, 9, 30), datetime(2026, 12, 7, 10, 30)),
                (datetime(2026, 12, 7, 10, 30), datetime(2026, 12, 7, 11)),
            ],
        )
        self.assertEqual(unscheduled[0]["remaining_duration_minutes"], 30)


if __name__ == "__main__":
    unittest.main()
