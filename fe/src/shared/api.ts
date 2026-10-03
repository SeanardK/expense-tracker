import { clearRefreshToken, readRefreshToken, saveRefreshToken } from './tokenStorage';

const baseUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:5050';
const accessLifetimeMs = 14 * 60 * 1000;
const timeoutMs = 15_000;

export interface User {
  id: number;
  email: string;
  createdAt: string;
}

export interface Session {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

interface Envelope<T> {
  message: string;
  data: T;
  meta?: Record<string, unknown>;
  code?: string;
  fields?: Record<string, string>;
}

interface Options {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  anonymous?: boolean;
}

let access: { token: string; expiresAt: number } | null = null;
let renewing: Promise<User | null> | null = null;
const endListeners = new Set<() => void>();

export function onSessionEnd(listener: () => void) {
  endListeners.add(listener);
  return () => {
    endListeners.delete(listener);
  };
}

export async function startSession(session: Session) {
  access = { token: session.accessToken, expiresAt: Date.now() + accessLifetimeMs };
  await saveRefreshToken(session.refreshToken);
}

export async function forgetSession() {
  access = null;
  await clearRefreshToken();
}

async function send<T>(path: string, options: Options, token?: string): Promise<Envelope<T>> {
  const query = Object.entries(options.query ?? {})
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => `${name}=${encodeURIComponent(String(value))}`)
    .join('&');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  let payload: Envelope<T>;
  try {
    response = await fetch(`${baseUrl}/api${path}${query ? `?${query}` : ''}`, {
      method: options.method ?? 'GET',
      headers: {
        ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });
    payload = (await response.json()) as Envelope<T>;
  } catch {
    throw new ApiError(0, 'ERR_NETWORK', 'Cannot reach the server. Check your connection and try again.');
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    throw new ApiError(response.status, payload.code ?? 'ERR_INTERNAL', payload.message, payload.fields);
  }
  return payload;
}

async function renew(): Promise<User | null> {
  const refreshToken = await readRefreshToken();
  if (!refreshToken) return null;
  try {
    const { data } = await send<Session>('/auth/refresh', { method: 'POST', body: { refreshToken } });
    await startSession(data);
    return data.user;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      await forgetSession();
      return null;
    }
    throw error;
  }
}

export function renewSession(): Promise<User | null> {
  renewing ??= renew().finally(() => {
    renewing = null;
  });
  return renewing;
}

async function renewOrEnd() {
  if (await renewSession()) return;
  endListeners.forEach((listener) => listener());
  throw new ApiError(401, 'ERR_UNAUTHORIZED', 'Your session has ended. Sign in again.');
}

export async function request<T>(path: string, options: Options = {}): Promise<Envelope<T>> {
  if (options.anonymous) return send<T>(path, options);
  if (!access || access.expiresAt <= Date.now()) await renewOrEnd();
  try {
    return await send<T>(path, options, access?.token);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    await renewOrEnd();
    return send<T>(path, options, access?.token);
  }
}

export async function endSession() {
  const refreshToken = await readRefreshToken();
  if (refreshToken) {
    await send('/auth/logout', { method: 'POST', body: { refreshToken } }).catch(() => undefined);
  }
  await forgetSession();
}
