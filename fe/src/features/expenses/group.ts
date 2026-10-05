import { fromIsoDate, longDate, toIsoDate } from '@/shared/format';
import type { Expense } from './data';

export interface DaySection {
  date: string;
  title: string;
  total: string;
  data: Expense[];
}

export function dayTitle(date: string, today: Date = new Date()): string {
  if (date === toIsoDate(today)) return 'Today';
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (date === toIsoDate(yesterday)) return 'Yesterday';
  const full = longDate(date);
  return fromIsoDate(date).getFullYear() === today.getFullYear() ? full.replace(/ \d{4}$/, '') : full;
}

const cents = (amount: string) => Math.round(Number(amount) * 100);

export function groupByDay(expenses: Expense[], today: Date = new Date()): DaySection[] {
  const days = new Map<string, Expense[]>();
  for (const expense of expenses) {
    days.set(expense.date, [...(days.get(expense.date) ?? []), expense]);
  }
  return [...days].map(([date, data]) => ({
    date,
    title: dayTitle(date, today),
    total: (data.reduce((sum, expense) => sum + cents(expense.amount), 0) / 100).toFixed(2),
    data,
  }));
}
