import { type TaskCategory } from '@/lib/tasks';

export type RepeatFrequency = 'none' | 'daily' | 'weekly';

export type FixedBlock = {
  fixed_block_id: number;
  user_id: number;
  title: string;
  category: TaskCategory;
  start_datetime: string;
  end_datetime: string;
  repeat_frequency: RepeatFrequency;
  repeat_days: number[];
  repeat_until: string | null;
};

export type CreateFixedBlockInput = Pick<
  FixedBlock,
  | 'title'
  | 'category'
  | 'start_datetime'
  | 'end_datetime'
  | 'repeat_frequency'
  | 'repeat_days'
  | 'repeat_until'
>;

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://127.0.0.1:8000';

async function readResponse<T>(response: Response): Promise<T> {
  const data: unknown = await response.json();
  if (!response.ok) {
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

  return data as T;
}

export async function getFixedBlocks(accessToken: string): Promise<FixedBlock[]> {
  const response = await fetch(`${apiBaseUrl}/fixed-blocks`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const blocks = await readResponse<unknown>(response);
  if (!Array.isArray(blocks)) {
    throw new Error('The server returned an unexpected fixed-commitment list.');
  }

  return blocks as FixedBlock[];
}

export async function createFixedBlock(
  accessToken: string,
  block: CreateFixedBlockInput,
): Promise<FixedBlock> {
  const response = await fetch(`${apiBaseUrl}/fixed-blocks`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(block),
  });

  return readResponse<FixedBlock>(response);
}

export async function updateFixedBlock(
  fixedBlockId: number,
  accessToken: string,
  block: CreateFixedBlockInput,
): Promise<FixedBlock> {
  const response = await fetch(`${apiBaseUrl}/fixed-blocks/${fixedBlockId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(block),
  });

  return readResponse<FixedBlock>(response);
}

export async function deleteFixedBlock(
  fixedBlockId: number,
  accessToken: string,
): Promise<void> {
  const response = await fetch(`${apiBaseUrl}/fixed-blocks/${fixedBlockId}`, {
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
