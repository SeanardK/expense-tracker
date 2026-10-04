import { useMutation, useQueryClient } from '@tanstack/react-query';
import { request } from '@/shared/api';

export interface Expense {
  id: number;
  categoryId: number | null;
  amount: string;
  date: string;
  note: string | null;
}

export interface ExpenseDraft {
  categoryId: number | null;
  amount: string;
  date: string;
  note: string | null;
}

export function useRefreshSpending() {
  const client = useQueryClient();
  return () =>
    Promise.all(
      ['expenses', 'expense', 'summary'].map((key) => client.invalidateQueries({ queryKey: [key] })),
    );
}

export function useCreateExpense() {
  const refresh = useRefreshSpending();
  return useMutation({
    mutationFn: async (draft: ExpenseDraft) =>
      (await request<Expense>('/expenses', { method: 'POST', body: draft })).data,
    onSuccess: refresh,
  });
}
