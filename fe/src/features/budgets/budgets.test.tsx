import { act, screen } from '@testing-library/react-native';
import { Alert, type AlertButton } from 'react-native';
import { toMonth } from '@/shared/format';
import { openApp } from '@/test/render';
import type { Routes } from '@/test/server';

const month = toMonth(new Date());

const food = {
  budgetId: 1,
  categoryId: 1,
  name: 'Food',
  color: '#E07A3F',
  limitAmount: '500000.00',
  spent: '200000.00',
  remaining: '300000.00',
};

describe('budgets', () => {
  afterEach(() => jest.restoreAllMocks());

  const openBudgets = async (routes: Routes = {}) => {
    let removed = false;
    const context = await openApp({
      [`GET /summary/${month}`]: () => ({
        data: { month, total: '200000.00', byCategory: [], budgets: removed ? [] : [food] },
      }),
      'DELETE /budgets/1': () => {
        removed = true;
        return { data: null };
      },
      ...routes,
    });
    await context.user.press(screen.getByRole('button', { name: /Budgets/ }));
    await screen.findByRole('header', { name: 'Budgets' });
    await screen.findByText('Left across all budgets');
    return context;
  };

  const card = () => screen.getByRole('button', { name: /Food budget/ });

  it('shows what is left and what was spent', async () => {
    await openBudgets();
    expect(card()).toHaveAccessibleName('Food budget, Rp 300.000 left, spent Rp 200.000 of Rp 500.000');
  });

  it('adds a budget only for categories without one', async () => {
    const { calls, user } = await openBudgets({ 'POST /budgets': () => ({ status: 201, data: {} }) });
    await user.press(screen.getByRole('button', { name: 'Add a budget' }));
    await screen.findByRole('header', { name: 'New budget' });

    expect(screen.queryByRole('button', { name: 'Food' })).toBeNull();
    await user.press(await screen.findByRole('button', { name: 'Transport' }));
    await user.type(screen.getByLabelText('Monthly limit in rupiah'), '400000');
    await user.press(screen.getByRole('button', { name: 'Save budget' }));

    expect(await screen.findByRole('header', { name: 'Budgets' })).toBeTruthy();
    expect(calls['POST /budgets']?.[0]?.body).toEqual({ categoryId: 2, month, limitAmount: '400000' });
  });

  it('changes the limit of an existing budget', async () => {
    const { calls, user } = await openBudgets({ 'PATCH /budgets/1': () => ({ data: {} }) });
    await user.press(card());
    const field = await screen.findByLabelText('Monthly limit in rupiah');
    expect(field.props.value).toBe('500.000');

    await user.clear(field);
    await user.type(field, '750000');
    await user.press(screen.getByRole('button', { name: 'Save budget' }));

    expect(await screen.findByRole('header', { name: 'Budgets' })).toBeTruthy();
    expect(calls['PATCH /budgets/1']?.[0]?.body).toEqual({ limitAmount: '750000' });
  });

  it('asks before deleting', async () => {
    let buttons: AlertButton[] = [];
    jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, options) => {
      buttons = options ?? [];
    });
    const { calls, user } = await openBudgets();
    await user.press(card());
    await user.press(await screen.findByRole('button', { name: 'Delete budget' }));
    expect(calls['DELETE /budgets/1']).toBeUndefined();

    await act(async () => buttons.find((button) => button.text === 'Delete')!.onPress!());

    expect(await screen.findByText('No budgets for this month')).toBeTruthy();
  });
});
