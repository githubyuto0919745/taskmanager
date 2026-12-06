export type TaskStatus = 'todo' | 'in_progress' | 'completed';
export type TaskCategory = 'School' | 'Work' | 'Personal' | 'Health' | 'Other';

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
};

export type CreateTaskInput = Omit<Task, 'task_id' | 'user_id'>;
export type UpdateTaskInput = Partial<CreateTaskInput>;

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
