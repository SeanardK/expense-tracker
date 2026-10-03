import { render, screen, userEvent } from '@testing-library/react-native';
import { forgetSession } from '@/shared/api';
import { readRefreshToken, saveRefreshToken } from '@/shared/tokenStorage';
import { mockApi, session, type Routes } from '@/test/server';
import App from '../../../App';

const open = async (routes: Routes) => {
  const calls = mockApi(routes);
  await render(<App />);
  return calls;
};

describe('signing in', () => {
  beforeEach(async () => {
    await forgetSession();
  });

  const fill = async (user: ReturnType<typeof userEvent.setup>, email: string, password: string) => {
    await user.type(screen.getByLabelText('Email'), email);
    await user.type(screen.getByLabelText('Password'), password);
  };

  it('signs in and shows the tabs', async () => {
    const user = userEvent.setup();
    const calls = await open({ 'POST /auth/login': () => ({ data: session() }) });
    await screen.findByRole('header', { name: 'Sign in' });

    await fill(user, ' demo@example.test ', 'password123');
    await user.press(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('header', { name: 'Overview' })).toBeTruthy();
    expect(calls['POST /auth/login']?.[0]?.body).toEqual({ email: 'demo@example.test', password: 'password123' });
    expect(await readRefreshToken()).toBe('refresh-1');
  });

  it('shows a wrong password next to the field', async () => {
    const user = userEvent.setup();
    await open({
      'POST /auth/login': () => ({ status: 401, code: 'ERR_UNAUTHORIZED', message: 'Email or password is wrong.' }),
    });
    await screen.findByRole('header', { name: 'Sign in' });

    await fill(user, 'demo@example.test', 'nope');
    await user.press(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Email or password is wrong.')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Sign in' })).toBeTruthy();
  });

  it('shows register validation from the server', async () => {
    const user = userEvent.setup();
    await open({
      'POST /auth/register': () => ({
        status: 422,
        code: 'ERR_VALIDATION',
        fields: { password: 'Use 8 to 72 characters.' },
      }),
    });
    await user.press(await screen.findByRole('button', { name: 'Create an account' }));
    await screen.findByRole('header', { name: 'Create an account' });

    await fill(user, 'demo@example.test', 'short');
    await user.press(screen.getByRole('button', { name: 'Create an account' }));

    expect(await screen.findByText('Use 8 to 72 characters.')).toBeTruthy();
  });

  it('restores a stored session', async () => {
    await saveRefreshToken('refresh-0');
    await open({ 'POST /auth/refresh': () => ({ data: session() }) });
    expect(await screen.findByRole('header', { name: 'Overview' })).toBeTruthy();
  });

  it('offers a retry when the server is down', async () => {
    await saveRefreshToken('refresh-0');
    await open({});
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeTruthy();
  });
});
