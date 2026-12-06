import unittest
from datetime import datetime

from pydantic import ValidationError

from routers.tasks import TaskCreate, TaskUpdate


class TaskCategoryTests(unittest.TestCase):
    def test_category_defaults_to_other(self):
        task = TaskCreate(
            title="Read chapter",
            priority=2,
            deadline=datetime(2026, 12, 10, 17, 0),
            estimated_duration_minutes=30,
        )

        self.assertEqual(task.category, "Other")

    def test_accepts_supported_category(self):
        task = TaskCreate(
            title="Finish essay",
            category="School",
            priority=1,
            deadline=datetime(2026, 12, 10, 17, 0),
            estimated_duration_minutes=90,
        )

        self.assertEqual(task.category, "School")

    def test_rejects_unknown_category(self):
        with self.assertRaises(ValidationError):
            TaskCreate(
                title="Read chapter",
                category="Unsorted",
                priority=2,
                deadline=datetime(2026, 12, 10, 17, 0),
                estimated_duration_minutes=30,
            )

    def test_category_can_be_updated(self):
        task = TaskUpdate(category="Health")

        self.assertEqual(task.category, "Health")
