import { useMutation, useQueryClient } from '@tanstack/react-query';
import { request } from '@/shared/api';

function useBudgetMutation<Input>(send: (input: Input) => Promise<unknown>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: () => client.invalidateQueries({ queryKey: ['summary'] }),
  });
}

export const useCreateBudget = () =>
  useBudgetMutation((body: { categoryId: number; month: string; limitAmount: string }) =>
    request('/budgets', { method: 'POST', body }),
  );

export const useUpdateBudget = () =>
  useBudgetMutation(({ id, limitAmount }: { id: number; limitAmount: string }) =>
    request(`/budgets/${id}`, { method: 'PATCH', body: { limitAmount } }),
  );

export const useDeleteBudget = () =>
  useBudgetMutation((id: number) => request(`/budgets/${id}`, { method: 'DELETE' }));
