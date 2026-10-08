import { act, screen } from '@testing-library/react-native';
import { Alert, type AlertButton } from 'react-native';
import { readRefreshToken } from '@/shared/tokenStorage';
import { categories, openApp } from '@/test/render';
import type { Routes } from '@/test/server';

const pets = { id: 7, name: 'Pets', color: '#AA5500', isPredefined: false };

describe('profile', () => {
  afterEach(() => jest.restoreAllMocks());

  const openProfile = async (routes: Routes = {}) => {
    let removed = false;
    const context = await openApp({
      'GET /categories': () => ({ data: removed ? categories : [...categories, pets] }),
      'DELETE /categories/7': () => {
        removed = true;
        return { data: null };
      },
      'POST /auth/logout': () => ({ data: null }),
      ...routes,
    });
    await context.user.press(screen.getByRole('button', { name: /Profile/ }));
    await screen.findByText('Pets');
    return context;
  };

  it('shows the account and protects built in categories', async () => {
    await openProfile();
    expect(screen.getByText('demo@example.test')).toBeTruthy();
    expect(screen.getByText('Joined September 2026')).toBeTruthy();
    expect(screen.getAllByText('Built in')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Delete Food' })).toBeNull();
  });

  it('deletes a custom category after asking', async () => {
    let buttons: AlertButton[] = [];
    jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, options) => {
      buttons = options ?? [];
    });
    const { calls, user } = await openProfile();

    await user.press(screen.getByRole('button', { name: 'Delete Pets' }));
    expect(calls['DELETE /categories/7']).toBeUndefined();
    await act(async () => buttons.find((button) => button.text === 'Delete')!.onPress!());

    await screen.findByText('Food');
    expect(screen.queryByText('Pets')).toBeNull();
  });

  it('signs out, revokes the token and forgets it', async () => {
    const { calls, user } = await openProfile();

    await user.press(screen.getByRole('button', { name: 'Sign out' }));

    expect(await screen.findByRole('header', { name: 'Sign in' })).toBeTruthy();
    expect(calls['POST /auth/logout']?.[0]?.body).toEqual({ refreshToken: 'refresh-1' });
    expect(await readRefreshToken()).toBeNull();
  });
});
