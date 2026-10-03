export interface Call {
  body: Record<string, unknown> | undefined;
  query: URLSearchParams;
  authorization: string | undefined;
}

export interface Reply {
  status?: number;
  data?: unknown;
  meta?: unknown;
  code?: string;
  message?: string;
  fields?: Record<string, string>;
}

export type Routes = Record<string, (call: Call) => Reply>;

export const user = { id: 1, email: 'demo@example.test', createdAt: '2026-09-01T00:00:00Z' };

export const session = (suffix = '1') => ({
  accessToken: `access-${suffix}`,
  refreshToken: `refresh-${suffix}`,
  user,
});

export function mockApi(routes: Routes) {
  const calls: Record<string, Call[]> = {};
  globalThis.fetch = jest.fn(async (input: unknown, init: RequestInit = {}) => {
    const url = new URL(String(input));
    const key = `${init.method ?? 'GET'} ${url.pathname.replace(/^\/api/, '')}`;
    const headers = (init.headers ?? {}) as Record<string, string>;
    const call: Call = {
      body: init.body ? JSON.parse(String(init.body)) : undefined,
      query: url.searchParams,
      authorization: headers.Authorization,
    };
    (calls[key] ??= []).push(call);
    const handler = routes[key];
    if (!handler) throw new Error(`No route for ${key}`);
    const { status = 200, message = 'ok', ...rest } = handler(call);
    return { ok: status < 400, status, json: async () => ({ message, ...rest }) } as Response;
  }) as typeof fetch;
  return calls;
}
