import { act, screen } from '@testing-library/react-native';
import { Alert, type AlertButton } from 'react-native';
import { toIsoDate } from '@/shared/format';
import { openApp } from '@/test/render';
import type { Routes } from '@/test/server';

const expense = {
  id: 5,
  categoryId: 1,
  amount: '45000.00',
  date: toIsoDate(new Date()),
  note: 'Demo: lunch',
};

const page = (data: unknown[]) => ({
  data,
  meta: { page: 1, limit: 20, total: data.length, totalAmount: '45000.00' },
});

describe('editing and deleting', () => {
  afterEach(() => jest.restoreAllMocks());

  const openExpense = async (routes: Routes) => {
    let removed = false;
    const context = await openApp({
      'GET /expenses': () => page(removed ? [] : [expense]),
      'GET /expenses/5': () => ({ data: expense }),
      'DELETE /expenses/5': () => {
        removed = true;
        return { data: null };
      },
      ...routes,
    });
    await context.user.press(screen.getByRole('button', { name: /Expenses/ }));
    await context.user.press(await screen.findByRole('button', { name: /Demo: lunch/ }));
    await screen.findByRole('header', { name: 'Edit expense' });
    await screen.findByRole('button', { name: 'Food' });
    return context;
  };

  it('prefills the form and saves the change', async () => {
    const { calls, user } = await openExpense({ 'PATCH /expenses/5': () => ({ data: expense }) });
    const amount = screen.getByLabelText('Amount in rupiah');
    expect(amount.props.value).toBe('45.000');
    expect(screen.getByRole('button', { name: 'Food' })).toBeSelected();

    await user.clear(amount);
    await user.type(amount, '50000');
    await user.press(screen.getByRole('button', { name: 'Save expense' }));

    expect(await screen.findByRole('header', { name: 'Expenses' })).toBeTruthy();
    expect(calls['PATCH /expenses/5']?.[0]?.body).toEqual({
      categoryId: 1,
      amount: '50000',
      date: expense.date,
      note: 'Demo: lunch',
    });
  });

  it('asks before deleting and refreshes the list', async () => {
    let buttons: AlertButton[] = [];
    jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, options) => {
      buttons = options ?? [];
    });
    const { calls, user } = await openExpense({});

    await user.press(screen.getByRole('button', { name: 'Delete expense' }));
    expect(calls['DELETE /expenses/5']).toBeUndefined();
    await act(async () => buttons.find((button) => button.text === 'Delete')!.onPress!());

    expect(await screen.findByText('Nothing here')).toBeTruthy();
    expect(calls['DELETE /expenses/5']).toHaveLength(1);
  });

  it('says when the expense no longer exists', async () => {
    await expect(
      (async () => {
        const context = await openApp({
          'GET /expenses': () => page([expense]),
          'GET /expenses/5': () => ({ status: 404, code: 'ERR_NOT_FOUND', message: 'That expense was not found.' }),
        });
        await context.user.press(screen.getByRole('button', { name: /Expenses/ }));
        await context.user.press(await screen.findByRole('button', { name: /Demo: lunch/ }));
        return screen.findByText('That expense was not found.');
      })(),
    ).resolves.toBeTruthy();
  });
});
