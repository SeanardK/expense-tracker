import { dayTitle, groupByDay } from './group';

const today = new Date(2026, 8, 15);

describe('grouping expenses by day', () => {
  it.each([
    ['2026-09-15', 'Today'],
    ['2026-09-14', 'Yesterday'],
    ['2026-09-01', '1 September'],
    ['2025-12-31', '31 December 2025'],
  ])('titles %s as %s', (date, title) => {
    expect(dayTitle(date, today)).toBe(title);
  });

  it('keeps order and adds without floating point drift', () => {
    const row = (id: number, date: string, amount: string) => ({ id, date, amount, categoryId: 1, note: null });
    const sections = groupByDay(
      [row(3, '2026-09-15', '0.10'), row(2, '2026-09-15', '0.20'), row(1, '2026-09-14', '5.00')],
      today,
    );
    expect(sections.map((section) => [section.title, section.total, section.data.length])).toEqual([
      ['Today', '0.30', 2],
      ['Yesterday', '5.00', 1],
    ]);
  });
});
