import { type TaskCategory } from '@/lib/tasks';

export type PlannedBlock = {
  planned_block_id: number;
  task_id: number;
  title: string;
  category: TaskCategory;
  priority: 1 | 2 | 3;
  deadline: string;
  estimated_duration_minutes: number;
  start_datetime: string;
  end_datetime: string;
  status: 'suggested' | 'accepted';
};

export type ScheduledSession = PlannedBlock;

export type UnscheduledTask = {
  task_id: number;
  title: string;
  deadline: string;
  remaining_duration_minutes: number;
  reason: string;
};

export type SchedulePreview = {
  scheduled: ScheduledSession[];
  unscheduled: UnscheduledTask[];
};

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://127.0.0.1:8000';

async function throwResponseError(response: Response): Promise<never> {
  const data: unknown = await response.json();
  const detail =
    typeof data === 'object' && data !== null && 'detail' in data
      ? data.detail
      : null;
  const message =
    typeof detail === 'string'
      ? detail
      : Array.isArray(detail) &&
          typeof detail[0] === 'object' &&
          detail[0] !== null &&
          'msg' in detail[0] &&
          typeof detail[0].msg === 'string'
        ? detail[0].msg
        : `The server returned an error (${response.status}).`;
  throw new Error(message);
}

export async function getPlannedSchedule(accessToken: string): Promise<PlannedBlock[]> {
  const response = await fetch(`${apiBaseUrl}/schedule/planned`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) {
    await throwResponseError(response);
  }

  const data: unknown = await response.json();
  if (!Array.isArray(data)) {
    throw new Error('The server returned an unexpected planned schedule.');
  }

  return data as PlannedBlock[];
}

export async function generateSchedule(
  accessToken: string,
  start_datetime: string,
  end_datetime: string,
): Promise<SchedulePreview> {
  const response = await fetch(`${apiBaseUrl}/schedule/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ start_datetime, end_datetime }),
  });
  if (!response.ok) {
    await throwResponseError(response);
  }

  return (await response.json()) as SchedulePreview;
}
