import unittest
from datetime import datetime
from unittest.mock import patch

from fastapi import HTTPException

from auth import CurrentUser
from routers.fixed_blocks import (
    FixedBlockCreate,
    delete_fixed_block,
    update_fixed_block,
)


class FixedBlockRouteTests(unittest.TestCase):
    def setUp(self):
        self.current_user = CurrentUser(
            user_id=12,
            name="Test User",
            email="test@example.com",
        )
        self.block = FixedBlockCreate(
            title="Class",
            category="School",
            start_datetime=datetime(2026, 12, 7, 9),
            end_datetime=datetime(2026, 12, 7, 10),
        )

    @patch("routers.fixed_blocks.engine")
    def test_update_returns_the_updated_schedule(self, engine):
        row = {
            "fixed_block_id": 45,
            "user_id": self.current_user.user_id,
            "title": self.block.title,
            "category": self.block.category,
            "start_datetime": self.block.start_datetime,
            "end_datetime": self.block.end_datetime,
            "repeat_frequency": self.block.repeat_frequency,
            "repeat_days": self.block.repeat_days,
            "repeat_until": self.block.repeat_until,
        }
        connection = engine.begin.return_value.__enter__.return_value
        (
            connection.execute.return_value.mappings.return_value.one_or_none.return_value
        ) = row

        result = update_fixed_block(45, self.block, self.current_user)

        self.assertEqual(result, row)
        parameters = connection.execute.call_args.args[1]
        self.assertEqual(parameters["user_id"], self.current_user.user_id)
        self.assertEqual(parameters["fixed_block_id"], 45)

    @patch("routers.fixed_blocks.engine")
    def test_update_returns_not_found_for_another_users_schedule(self, engine):
        connection = engine.begin.return_value.__enter__.return_value
        (
            connection.execute.return_value.mappings.return_value.one_or_none.return_value
        ) = None

        with self.assertRaises(HTTPException) as raised:
            update_fixed_block(45, self.block, self.current_user)

        self.assertEqual(raised.exception.status_code, 404)

    @patch("routers.fixed_blocks.engine")
    def test_delete_returns_no_content(self, engine):
        connection = engine.begin.return_value.__enter__.return_value
        connection.execute.return_value.scalar_one_or_none.return_value = 45

        response = delete_fixed_block(45, self.current_user)

        self.assertEqual(response.status_code, 204)
        parameters = connection.execute.call_args.args[1]
        self.assertEqual(parameters["user_id"], self.current_user.user_id)
        self.assertEqual(parameters["fixed_block_id"], 45)

    @patch("routers.fixed_blocks.engine")
    def test_delete_returns_not_found_for_another_users_schedule(self, engine):
        connection = engine.begin.return_value.__enter__.return_value
        connection.execute.return_value.scalar_one_or_none.return_value = None

        with self.assertRaises(HTTPException) as raised:
            delete_fixed_block(45, self.current_user)

        self.assertEqual(raised.exception.status_code, 404)


if __name__ == "__main__":
    unittest.main()
