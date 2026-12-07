export type TaskStatus = 'todo' | 'in_progress' | 'completed';
export type TaskCategory = 'School' | 'Work' | 'Personal' | 'Health' | 'Other';
export type TaskRepeatFrequency = 'none' | 'daily' | 'weekly';

export type Task = {
  task_id: number;
  user_id: number;
  title: string;
  description: string | null;
  category: TaskCategory;
  priority: 1 | 2 | 3;
  deadline: string;
  estimated_duration_minutes: number;
  status: TaskStatus;
  task_series_id: number | null;
  repeat_frequency: TaskRepeatFrequency;
  repeat_days: number[];
  repeat_until: string | null;
  repeat_active: boolean;
};

export type CreateTaskInput = Omit<
  Task,
  | 'task_id'
  | 'user_id'
  | 'task_series_id'
  | 'repeat_frequency'
  | 'repeat_days'
  | 'repeat_until'
  | 'repeat_active'
> & {
  repeat_frequency?: TaskRepeatFrequency;
  repeat_days?: number[];
  repeat_until?: string | null;
};

export type UpdateTaskInput = Partial<
  Pick<
    Task,
    | 'title'
    | 'description'
    | 'category'
    | 'priority'
    | 'deadline'
    | 'estimated_duration_minutes'
    | 'status'
  >
>;

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://127.0.0.1:8000';

async function readTaskResponse(response: Response): Promise<Task> {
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

  return data as Task;
}

export async function getTasks(accessToken: string): Promise<Task[]> {
  const response = await fetch(`${apiBaseUrl}/tasks`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) {
    throw new Error(`The server returned an error (${response.status}).`);
  }

  const data: unknown = await response.json();
  if (!Array.isArray(data)) {
    throw new Error('The server returned an unexpected task list.');
  }

  return data as Task[];
}

export async function createTask(
  accessToken: string,
  task: CreateTaskInput,
): Promise<Task> {
  const response = await fetch(`${apiBaseUrl}/tasks`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(task),
  });

  return readTaskResponse(response);
}

export async function updateTask(
  taskId: number,
  accessToken: string,
  task: UpdateTaskInput,
): Promise<Task> {
  const response = await fetch(`${apiBaseUrl}/tasks/${taskId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(task),
  });

  return readTaskResponse(response);
}

export async function deleteTask(
  taskId: number,
  accessToken: string,
): Promise<void> {
  const response = await fetch(`${apiBaseUrl}/tasks/${taskId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    const data: unknown = await response.json();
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
}

export async function stopTaskSeries(
  taskSeriesId: number,
  accessToken: string,
): Promise<number[]> {
  const response = await fetch(
    `${apiBaseUrl}/task-series/${taskSeriesId}/stop`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );
  if (!response.ok) {
    const data: unknown = await response.json();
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

  const data: unknown = await response.json();
  if (
    typeof data !== 'object' ||
    data === null ||
    !('removed_task_ids' in data) ||
    !Array.isArray(data.removed_task_ids) ||
    !data.removed_task_ids.every((taskId) => typeof taskId === 'number')
  ) {
    throw new Error('The server returned an unexpected repeat-series response.');
  }

  return data.removed_task_ids;
}

export async function markTaskCompleted(
  taskId: number,
  accessToken: string,
): Promise<Task> {
  const response = await fetch(`${apiBaseUrl}/tasks/${taskId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ status: 'completed' }),
  });

  return readTaskResponse(response);
}
