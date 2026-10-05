import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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

export interface ExpenseMeta {
  page: number;
  limit: number;
  total: number;
  totalAmount: string;
}

export interface ExpenseQuery {
  startDate: string;
  endDate: string;
  categoryId: number | null;
}

export function useExpenseList({ startDate, endDate, categoryId }: ExpenseQuery, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: ['expenses', startDate, endDate, categoryId],
    enabled,
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const query = { startDate, endDate, categoryId: categoryId ?? undefined, page: pageParam };
      const { data, meta } = await request<Expense[]>('/expenses', { query });
      return { data, meta: meta as unknown as ExpenseMeta };
    },
    getNextPageParam: ({ meta }) => (meta.page * meta.limit < meta.total ? meta.page + 1 : undefined),
  });
}

export function useExpense(id: number | undefined) {
  return useQuery({
    queryKey: ['expense', id],
    enabled: id !== undefined,
    queryFn: async () => (await request<Expense>(`/expenses/${id}`)).data,
  });
}

export function useUpdateExpense() {
  const refresh = useRefreshSpending();
  return useMutation({
    mutationFn: async ({ id, draft }: { id: number; draft: ExpenseDraft }) =>
      (await request<Expense>(`/expenses/${id}`, { method: 'PATCH', body: draft })).data,
    onSuccess: refresh,
  });
}

export function useDeleteExpense() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => request<null>(`/expenses/${id}`, { method: 'DELETE' }),
    onSuccess: async (_, id) => {
      client.removeQueries({ queryKey: ['expense', id] });
      await Promise.all(['expenses', 'summary'].map((key) => client.invalidateQueries({ queryKey: [key] })));
    },
  });
}
