import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { categoryApi } from '../services/api';
import { Category } from '../types';

export const categoryKeys = {
  all: ['categories'] as const,
  public: () => [...categoryKeys.all, 'public'] as const,
};

type UseCategoriesResult = {
  categories: Category[];
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetchCategories: () => Promise<unknown>;
};

export function useCategories(): UseCategoriesResult {
  const queryClient = useQueryClient();
  const queryKey = categoryKeys.public();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handler = () => {
      queryClient.invalidateQueries({ queryKey });
    };

    window.addEventListener('telfresh_categories_updated', handler);
    return () => window.removeEventListener('telfresh_categories_updated', handler);
  }, [queryClient, queryKey]);

  const query = useQuery({
    queryKey,
    queryFn: async () => {
      const categories = await categoryApi.fetchCategories();
      return Array.isArray(categories) ? categories : [];
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    retry: 1,
  });

  return {
    categories: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: (query.error as Error | null) ?? null,
    refetchCategories: query.refetch,
  };
}
