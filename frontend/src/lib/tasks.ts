export type TaskStatus = 'todo' | 'in_progress' | 'completed';

export type Task = {
  task_id: number;
  user_id: number;
  title: string;
  description: string | null;
  priority: 1 | 2 | 3;
  deadline: string;
  estimated_duration_minutes: number;
  status: TaskStatus;
};

export type CreateTaskInput = Omit<Task, 'task_id'>;

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://127.0.0.1:8000';

export async function getTasks(): Promise<Task[]> {
  const response = await fetch(`${apiBaseUrl}/tasks`);
  if (!response.ok) {
    throw new Error(`The server returned an error (${response.status}).`);
  }

  const data: unknown = await response.json();
  if (!Array.isArray(data)) {
    throw new Error('The server returned an unexpected task list.');
  }

  return data as Task[];
}

export async function createTask(task: CreateTaskInput): Promise<Task> {
  const response = await fetch(`${apiBaseUrl}/tasks`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(task),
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

  return data as Task;
}
