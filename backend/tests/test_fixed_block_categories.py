import unittest
from datetime import datetime

from pydantic import ValidationError

from routers.fixed_blocks import FixedBlockCreate


class FixedBlockCategoryTests(unittest.TestCase):
    def test_category_defaults_to_other(self):
        block = FixedBlockCreate(
            title="Class",
            start_datetime=datetime(2026, 12, 7, 9),
            end_datetime=datetime(2026, 12, 7, 10),
        )

        self.assertEqual(block.category, "Other")

    def test_accepts_supported_category(self):
        block = FixedBlockCreate(
            title="Class",
            category="School",
            start_datetime=datetime(2026, 12, 7, 9),
            end_datetime=datetime(2026, 12, 7, 10),
        )

        self.assertEqual(block.category, "School")

    def test_rejects_unknown_category(self):
        with self.assertRaises(ValidationError):
            FixedBlockCreate(
                title="Class",
                category="Unsorted",
                start_datetime=datetime(2026, 12, 7, 9),
                end_datetime=datetime(2026, 12, 7, 10),
            )


if __name__ == "__main__":
    unittest.main()
