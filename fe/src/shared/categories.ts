import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { request } from './api';
import type { IconName } from './ui/Icon';

export interface Category {
  id: number;
  name: string;
  color: string;
  isPredefined: boolean;
}

export const uncategorized = { name: 'Uncategorized', color: '#8A8F98' };

export const categoryColors = ['#E07A3F', '#3E8FB0', '#B0578D', '#C9A227', '#4F9D69', '#8A8F98'];

const builtInIcons: Record<string, IconName> = {
  Food: 'silverware-fork-knife',
  Transport: 'bus',
  Entertainment: 'movie-open-outline',
  Utilities: 'lightning-bolt-outline',
  Health: 'heart-pulse',
  Other: 'dots-horizontal',
};

export const categoryIcon = (name: string): IconName => builtInIcons[name] ?? 'tag-outline';

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await request<Category[]>('/categories')).data,
  });
}

export function useCreateCategory() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input: { name: string; color: string }) =>
      (await request<Category>('/categories', { method: 'POST', body: input })).data,
    onSuccess: () => client.invalidateQueries({ queryKey: ['categories'] }),
  });
}

export function useDeleteCategory() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => request<null>(`/categories/${id}`, { method: 'DELETE' }),
    onSuccess: () => client.invalidateQueries(),
  });
}
