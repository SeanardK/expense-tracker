import { useQuery } from '@tanstack/react-query';
import { request } from './api';

export interface CategoryTotal {
  categoryId: number | null;
  name: string;
  color: string;
  total: string;
}

export interface BudgetStatus {
  budgetId: number;
  categoryId: number;
  name: string;
  color: string;
  limitAmount: string;
  spent: string;
  remaining: string;
}

export interface Summary {
  month: string;
  total: string;
  byCategory: CategoryTotal[];
  budgets: BudgetStatus[];
}

export function useSummary(month: string) {
  return useQuery({
    queryKey: ['summary', month],
    queryFn: async () => (await request<Summary>(`/summary/${month}`)).data,
  });
}
