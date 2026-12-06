import logging
import os
from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from openai import OpenAI, OpenAIError
from pydantic import BaseModel, Field

from auth import CurrentUser, get_current_user

router = APIRouter(prefix="/ai", tags=["AI suggestions"])
logger = logging.getLogger(__name__)


class SuggestionRequest(BaseModel):
    goal: str = Field(min_length=3, max_length=1000)
    target_deadline: datetime


class TaskSuggestion(BaseModel):
    title: str
    description: str
    priority: Literal[1, 2, 3]
    deadline: str
    estimated_duration_minutes: int


class TaskSuggestionResponse(BaseModel):
    suggestions: list[TaskSuggestion]


def validate_suggestions(
    response: TaskSuggestionResponse,
    target_deadline: datetime,
    not_before: datetime,
) -> TaskSuggestionResponse:
    if not response.suggestions:
        raise ValueError("The response must contain at least one suggestion.")

    validated_suggestions: list[TaskSuggestion] = []
    for suggestion in response.suggestions[:2]:
        title = suggestion.title.strip()
        description = suggestion.description.strip()
        if not title or len(title) > 200:
            raise ValueError("A suggested task has an invalid title.")
        if len(description) > 1000:
            raise ValueError("A suggested task description is too long.")
        if not 1 <= suggestion.estimated_duration_minutes <= 480:
            raise ValueError("A suggested task has an invalid duration.")

        try:
            deadline = datetime.fromisoformat(
                suggestion.deadline.replace("Z", "+00:00")
            )
        except ValueError as error:
            raise ValueError("A suggested task has an invalid deadline.") from error

        if (
            deadline.tzinfo is None
            or deadline < not_before
            or deadline > target_deadline
        ):
            raise ValueError(
                "A suggested deadline must be in the future and on or before the target."
            )

        validated_suggestions.append(
            suggestion.model_copy(
                update={
                    "title": title,
                    "description": description,
                    "deadline": deadline.isoformat(),
                }
            )
        )

    return TaskSuggestionResponse(suggestions=validated_suggestions)


@router.post("/task-suggestions", response_model=TaskSuggestionResponse)
def suggest_tasks(
    request: SuggestionRequest,
    _current_user: CurrentUser = Depends(get_current_user),
) -> TaskSuggestionResponse:
    if request.target_deadline.tzinfo is None:
        raise HTTPException(
            status_code=422,
            detail="The target deadline must include a timezone.",
        )
    current_time = datetime.now(timezone.utc)
    if request.target_deadline <= current_time:
        raise HTTPException(
            status_code=422,
            detail="The target deadline must be in the future.",
        )

    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="AI suggestions are not configured. Set OPENAI_API_KEY in the backend environment.",
        )

    client = OpenAI(api_key=api_key, timeout=30.0, max_retries=1)
    try:
        response = client.responses.parse(
            model="gpt-4o-mini",
            max_output_tokens=1500,
            input=[
                {
                    "role": "system",
                    "content": (
                        "Break the user's goal into exactly 2 concrete, manageable tasks. "
                        "Return tasks in a sensible order. Priorities are 1 (high), "
                        "2 (medium), or 3 (low). Estimate active work time in minutes, "
                        "between 1 and 480. Assign each task an ISO 8601 deadline with "
                        "a timezone, after the current time, and no later than the "
                        "user's target deadline. Do not create calendar slots or claim "
                        "that tasks have been saved."
                    ),
                },
                {
                    "role": "user",
                    "content": (
                        f"Goal: {request.goal}\n"
                        f"Current time: {current_time.isoformat()}\n"
                        f"Target deadline: {request.target_deadline.isoformat()}"
                    ),
                },
            ],
            text_format=TaskSuggestionResponse,
        )
    except OpenAIError as error:
        logger.warning(
            "OpenAI task suggestion request failed (%s)",
            type(error).__name__,
        )
        raise HTTPException(
            status_code=502,
            detail="OpenAI could not generate suggestions. Try again later.",
        ) from error

    if response.output_parsed is None:
        raise HTTPException(
            status_code=502,
            detail="OpenAI returned no usable task suggestions. Try a different goal.",
        )

    try:
        return validate_suggestions(
            response.output_parsed,
            request.target_deadline,
            current_time,
        )
    except ValueError as error:
        logger.warning(
            "OpenAI returned invalid task suggestions (%s)",
            type(error).__name__,
        )
        raise HTTPException(
            status_code=502,
            detail="OpenAI returned invalid task suggestions. Please try again.",
        ) from error
