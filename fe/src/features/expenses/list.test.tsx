import { fireEvent, screen } from '@testing-library/react-native';
import { toIsoDate } from '@/shared/format';
import { openApp } from '@/test/render';
import type { Call } from '@/test/server';
import { periodRange } from './Filters';

const today = toIsoDate(new Date());
const row = (id: number, note: string | null, amount = '45000.00', categoryId: number | null = 1) => ({
  id,
  categoryId,
  amount,
  date: today,
  note,
});

const page = (data: unknown[], total = data.length, number = 1) => ({
  data,
  meta: { page: number, limit: 20, total, totalAmount: '723000.00' },
});

describe('expense list', () => {
  const openList = async (handler: (call: Call) => object) => {
    const context = await openApp({ 'GET /expenses': handler });
    await context.user.press(screen.getByRole('button', { name: /Expenses/ }));
    await screen.findByRole('header', { name: 'Expenses' });
    return context;
  };

  const last = (calls: Record<string, Call[]>) => calls['GET /expenses']!.at(-1)!.query;

  it('shows this month grouped by day with the total', async () => {
    const { calls } = await openList(() => page([row(2, 'Demo: lunch'), row(1, null, '5000.00', null)]));

    expect(await screen.findByLabelText('Demo: lunch, Food, Rp 45.000')).toBeTruthy();
    expect(screen.getByLabelText('Uncategorized, Uncategorized, Rp 5.000')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Today' })).toBeTruthy();
    expect(screen.getByText('Rp 723.000')).toBeTruthy();
    expect(screen.getByText('2 items')).toBeTruthy();
    expect(last(calls).get('startDate')).toBe(periodRange('thisMonth').startDate);
    expect(last(calls).get('categoryId')).toBeNull();
  });

  it('asks the server again when filters change', async () => {
    const { calls, user } = await openList(() => page([]));
    await screen.findByText('Nothing here');

    await user.press(screen.getByRole('button', { name: 'Last month' }));
    await user.press(screen.getByRole('button', { name: 'Transport' }));
    await screen.findByText('Nothing here');

    expect(last(calls).get('startDate')).toBe(periodRange('lastMonth').startDate);
    expect(last(calls).get('endDate')).toBe(periodRange('lastMonth').endDate);
    expect(last(calls).get('categoryId')).toBe('2');
  });

  it('loads the next page at the end of the list', async () => {
    const { calls } = await openList((call) => {
      const number = Number(call.query.get('page'));
      return page([row(number, `Demo: page ${number}`)], 21, number);
    });
    await screen.findByLabelText(/Demo: page 1/);

    await fireEvent(screen.getByTestId('expense-list'), 'endReached');

    expect(await screen.findByLabelText(/Demo: page 2/)).toBeTruthy();
    expect(calls['GET /expenses']?.map((call) => call.query.get('page'))).toEqual(['1', '2']);
  });

  it('offers a retry after a failure', async () => {
    let attempts = 0;
    const { user } = await openList(() =>
      attempts++ ? page([row(1, 'Demo: back')]) : { status: 500, code: 'ERR_INTERNAL', message: 'Something went wrong.' },
    );

    await user.press(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByLabelText(/Demo: back/)).toBeTruthy();
  });
});
