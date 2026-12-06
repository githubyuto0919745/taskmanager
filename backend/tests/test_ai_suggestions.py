import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import Mock, patch

from fastapi import HTTPException

from auth import CurrentUser
from routers.ai_suggestions import (
    SuggestionRequest,
    TaskSuggestion,
    TaskSuggestionResponse,
    suggest_tasks,
    validate_suggestions,
)


class ValidateSuggestionsTests(unittest.TestCase):
    def setUp(self):
        self.current_time = datetime.now(timezone.utc)
        self.target_deadline = self.current_time + timedelta(days=5)

    def test_trims_and_accepts_valid_suggestion(self):
        response = TaskSuggestionResponse(
            suggestions=[
                TaskSuggestion(
                    title="  Review notes  ",
                    description="  Read chapter summaries.  ",
                    priority=1,
                    deadline=(self.current_time + timedelta(days=1)).isoformat(),
                    estimated_duration_minutes=45,
                )
            ]
        )

        result = validate_suggestions(
            response,
            self.target_deadline,
            self.current_time,
        )

        self.assertEqual(result.suggestions[0].title, "Review notes")
        self.assertEqual(
            result.suggestions[0].description,
            "Read chapter summaries.",
        )

    def test_rejects_deadline_after_target(self):
        response = TaskSuggestionResponse(
            suggestions=[
                TaskSuggestion(
                    title="Review notes",
                    description="Read chapter summaries.",
                    priority=1,
                    deadline=(self.target_deadline + timedelta(hours=1)).isoformat(),
                    estimated_duration_minutes=45,
                )
            ]
        )

        with self.assertRaises(ValueError):
            validate_suggestions(
                response,
                self.target_deadline,
                self.current_time,
            )

    def test_rejects_deadline_without_timezone(self):
        response = TaskSuggestionResponse(
            suggestions=[
                TaskSuggestion(
                    title="Review notes",
                    description="Read chapter summaries.",
                    priority=1,
                    deadline=(self.current_time + timedelta(days=1)).replace(
                        tzinfo=None
                    ).isoformat(),
                    estimated_duration_minutes=45,
                )
            ]
        )

        with self.assertRaises(ValueError):
            validate_suggestions(
                response,
                self.target_deadline,
                self.current_time,
            )

    def test_caps_suggestions_at_two(self):
        response = TaskSuggestionResponse(
            suggestions=[
                TaskSuggestion(
                    title=f"Task {index}",
                    description="Complete a focused step.",
                    priority=2,
                    deadline=(self.current_time + timedelta(days=1)).isoformat(),
                    estimated_duration_minutes=30,
                )
                for index in range(5)
            ]
        )

        result = validate_suggestions(
            response,
            self.target_deadline,
            self.current_time,
        )

        self.assertEqual(len(result.suggestions), 2)

    def test_rejects_duration_over_eight_hours(self):
        response = TaskSuggestionResponse(
            suggestions=[
                TaskSuggestion(
                    title="Review notes",
                    description="Read chapter summaries.",
                    priority=1,
                    deadline=(self.current_time + timedelta(days=1)).isoformat(),
                    estimated_duration_minutes=481,
                )
            ]
        )

        with self.assertRaises(ValueError):
            validate_suggestions(
                response,
                self.target_deadline,
                self.current_time,
            )

    def test_suggest_tasks_returns_validated_provider_drafts(self):
        request = SuggestionRequest(
            goal="Prepare for a biology exam",
            target_deadline=self.target_deadline,
        )
        provider_response = Mock(
            output_parsed=TaskSuggestionResponse(
                suggestions=[
                    TaskSuggestion(
                        title="Review cell biology",
                        description="Summarize the key concepts.",
                        priority=1,
                        deadline=(self.current_time + timedelta(days=1)).isoformat(),
                        estimated_duration_minutes=45,
                    )
                ]
            )
        )

        with (
            patch.dict("os.environ", {"OPENAI_API_KEY": "test-key"}),
            patch("routers.ai_suggestions.OpenAI") as openai_client,
        ):
            openai_client.return_value.responses.parse.return_value = provider_response
            result = suggest_tasks(
                request,
                CurrentUser(user_id=1, name="Test User", email="test@example.com"),
            )

        self.assertEqual(result.suggestions[0].title, "Review cell biology")
        openai_client.return_value.responses.parse.assert_called_once()

    def test_suggest_tasks_requires_server_api_key(self):
        request = SuggestionRequest(
            goal="Prepare for a biology exam",
            target_deadline=self.target_deadline,
        )

        with (
            patch.dict("os.environ", {"OPENAI_API_KEY": ""}),
            patch("routers.ai_suggestions.OpenAI") as openai_client,
        ):
            with self.assertRaises(HTTPException) as raised:
                suggest_tasks(
                    request,
                    CurrentUser(user_id=1, name="Test User", email="test@example.com"),
                )

        self.assertEqual(raised.exception.status_code, 503)
        openai_client.assert_not_called()


if __name__ == "__main__":
    unittest.main()
