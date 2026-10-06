import { screen } from '@testing-library/react-native';
import { addMonths, monthLabel, toMonth } from '@/shared/format';
import { openApp } from '@/test/render';
import { share } from './Breakdown';

const month = toMonth(new Date());

const summary = (name: string) => ({
  data: {
    month: name,
    total: '400000.00',
    byCategory: [
      { categoryId: 4, name: 'Utilities', color: '#C9A227', total: '350000.00' },
      { categoryId: null, name: 'Uncategorized', color: '#8A8F98', total: '50000.00' },
    ],
    budgets: [
      {
        budgetId: 1,
        categoryId: 4,
        name: 'Utilities',
        color: '#C9A227',
        limitAmount: '300000.00',
        spent: '350000.00',
        remaining: '-50000.00',
      },
    ],
  },
});

const empty = (name: string) => ({ data: { month: name, total: '0.00', byCategory: [], budgets: [] } });

describe('overview', () => {
  it('shows the total, the split, and budgets that are over', async () => {
    await openApp({ [`GET /summary/${month}`]: () => summary(month) });

    expect(await screen.findByText('Rp 400.000')).toBeTruthy();
    expect(screen.getByLabelText('Spending split: Utilities 88%, Uncategorized 13%')).toBeTruthy();
    expect(screen.getByLabelText('Uncategorized, 13%, Rp 50.000')).toBeTruthy();
    expect(
      screen.getByLabelText('Utilities budget, Rp 50.000 over, spent Rp 350.000 of Rp 300.000'),
    ).toBeTruthy();
  });

  it('moves to the previous month', async () => {
    const previous = addMonths(month, -1);
    const { user } = await openApp({
      [`GET /summary/${month}`]: () => summary(month),
      [`GET /summary/${previous}`]: () => empty(previous),
    });
    await screen.findByText('Rp 400.000');

    await user.press(screen.getByRole('button', { name: 'Previous month' }));

    expect(await screen.findByText('No spending yet')).toBeTruthy();
    expect(screen.getByText(monthLabel(previous))).toBeTruthy();
  });

  it('keeps very small slices readable', () => {
    expect(share('1.00', '1000.00')).toBe('<1%');
    expect(share('500.00', '1000.00')).toBe('50%');
  });
});
