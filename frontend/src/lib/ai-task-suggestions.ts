export type TaskSuggestion = {
  title: string;
  description: string;
  priority: 1 | 2 | 3;
  deadline: string;
  estimated_duration_minutes: number;
};

export type TaskSuggestionPrefill = TaskSuggestion & {
  target_deadline: string;
};

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://127.0.0.1:8000';

export async function suggestTasks(
  accessToken: string,
  goal: string,
  targetDeadline: string,
): Promise<TaskSuggestion[]> {
  const response = await fetch(`${apiBaseUrl}/ai/task-suggestions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      goal,
      target_deadline: targetDeadline,
    }),
  });

  const data: unknown = await response.json();
  if (!response.ok) {
    const detail =
      typeof data === 'object' && data !== null && 'detail' in data
        ? data.detail
        : null;
    throw new Error(
      typeof detail === 'string'
        ? detail
        : `The server returned an error (${response.status}).`,
    );
  }

  if (
    typeof data !== 'object' ||
    data === null ||
    !('suggestions' in data) ||
    !Array.isArray(data.suggestions)
  ) {
    throw new Error('The server returned unexpected task suggestions.');
  }

  return data.suggestions as TaskSuggestion[];
}
