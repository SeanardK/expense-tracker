import {
  addMonths,
  amountToTyped,
  apiAmount,
  longDate,
  monthLabel,
  monthRange,
  rupiah,
  toIsoDate,
  typedAmount,
} from './format';

describe('money', () => {
  it.each([
    ['0.00', 'Rp 0'],
    ['722500.00', 'Rp 722.500'],
    ['1500000.50', 'Rp 1.500.000,50'],
    ['-50000.00', '-Rp 50.000'],
  ])('shows %s as %s', (amount, shown) => {
    expect(rupiah(amount)).toBe(shown);
  });

  it.each([
    ['45000', '45.000', '45000'],
    ['Rp 007', '7', '7'],
    ['12500,5', '12.500,5', '12500.5'],
    ['12500,', '12.500,', '12500'],
    ['1,234', '1,23', '1.23'],
    ['', '', ''],
  ])('reads %p as it is typed', (text, shown, sent) => {
    expect(typedAmount(text)).toBe(shown);
    expect(apiAmount(shown)).toBe(sent);
  });

  it('turns a stored amount back into the typed form', () => {
    expect(amountToTyped('45000.00')).toBe('45.000');
    expect(amountToTyped('45000.50')).toBe('45.000,50');
  });
});

describe('dates', () => {
  it('formats local dates and months', () => {
    expect(toIsoDate(new Date(2026, 8, 1))).toBe('2026-09-01');
    expect(longDate('2026-09-01')).toBe('1 September 2026');
    expect(monthLabel('2026-09')).toBe('September 2026');
  });

  it('moves between months and finds their bounds', () => {
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(monthRange('2028-02')).toEqual({ startDate: '2028-02-01', endDate: '2028-02-29' });
  });
});
