export type AuthUser = {
  user_id: number;
  name: string;
  email: string;
};

export type AuthSession = {
  access_token: string;
  token_type: 'bearer';
  expires_at: string;
  user: AuthUser;
};

type AccountInput = {
  email: string;
  password: string;
  name?: string;
};

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://127.0.0.1:8000';

async function readSession(response: Response): Promise<AuthSession> {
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

  return data as AuthSession;
}

async function submitCredentials(
  path: 'login' | 'register',
  input: AccountInput,
): Promise<AuthSession> {
  const response = await fetch(`${apiBaseUrl}/auth/${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });

  return readSession(response);
}

export function createAccount(input: Required<AccountInput>): Promise<AuthSession> {
  return submitCredentials('register', input);
}

export function signIn(input: Omit<AccountInput, 'name'>): Promise<AuthSession> {
  return submitCredentials('login', input);
}

export async function createLocalDemoSession(): Promise<AuthSession> {
  const response = await fetch(`${apiBaseUrl}/auth/dev-session`, {
    method: 'POST',
  });

  return readSession(response);
}

export async function signOut(accessToken: string): Promise<void> {
  const response = await fetch(`${apiBaseUrl}/auth/logout`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error(`The server returned an error (${response.status}).`);
  }
}
