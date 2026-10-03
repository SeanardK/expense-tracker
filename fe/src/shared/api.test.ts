import { mockApi, session } from '@/test/server';
import { ApiError, forgetSession, onSessionEnd, renewSession, request, startSession } from './api';
import { readRefreshToken, saveRefreshToken } from './tokenStorage';

const things = () => ({ data: ['thing'] });

describe('api client', () => {
  beforeEach(async () => {
    jest.useRealTimers();
    await forgetSession();
  });

  it('sends the bearer token and unwraps the envelope', async () => {
    const calls = mockApi({ 'GET /things': things });
    await startSession(session());

    const result = await request<string[]>('/things', { query: { page: 2, empty: undefined } });

    expect(result.data).toEqual(['thing']);
    expect(calls['GET /things']?.[0]?.authorization).toBe('Bearer access-1');
    expect(calls['GET /things']?.[0]?.query.toString()).toBe('page=2');
  });

  it('renews once for concurrent requests when the access token is old', async () => {
    const calls = mockApi({ 'GET /things': things, 'POST /auth/refresh': () => ({ data: session('2') }) });
    await saveRefreshToken('refresh-1');

    await Promise.all([request('/things'), request('/things')]);

    expect(calls['POST /auth/refresh']).toHaveLength(1);
    expect(calls['POST /auth/refresh']?.[0]?.body).toEqual({ refreshToken: 'refresh-1' });
    expect(calls['GET /things']?.map((call) => call.authorization)).toEqual(['Bearer access-2', 'Bearer access-2']);
    expect(await readRefreshToken()).toBe('refresh-2');
  });

  it('renews and replays after a 401', async () => {
    const calls = mockApi({
      'GET /things': (call) =>
        call.authorization === 'Bearer access-2' ? things() : { status: 401, code: 'ERR_UNAUTHORIZED' },
      'POST /auth/refresh': () => ({ data: session('2') }),
    });
    await startSession(session());

    await expect(request('/things')).resolves.toMatchObject({ data: ['thing'] });
    expect(calls['GET /things']).toHaveLength(2);
  });

  it('ends the session when the refresh token is refused', async () => {
    mockApi({ 'POST /auth/refresh': () => ({ status: 401, code: 'ERR_UNAUTHORIZED' }) });
    await saveRefreshToken('spent');
    const ended = jest.fn();
    const stop = onSessionEnd(ended);

    await expect(request('/things')).rejects.toMatchObject({ code: 'ERR_UNAUTHORIZED' });

    expect(ended).toHaveBeenCalledTimes(1);
    expect(await readRefreshToken()).toBeNull();
    stop();
  });

  it('keeps the refresh token when the server cannot be reached', async () => {
    mockApi({});
    await saveRefreshToken('keep-me');

    await expect(renewSession()).rejects.toBeInstanceOf(ApiError);
    expect(await readRefreshToken()).toBe('keep-me');
  });
});
