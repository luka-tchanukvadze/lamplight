import { QueryClient } from '@tanstack/react-query';
import { type CartItem, isRefusal } from './api';

export const queryKeys = {
  products: ['products'] as const,
  quotes: ['quote'] as const,
  quote: (items: CartItem[]) => ['quote', items] as const,
  order: (id: string) => ['order', id] as const,
};

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Without this the browser would refetch at once what the server has
        // just rendered
        staleTime: 10_000,
        // A refusal is the same every time, so only other failures retry
        retry: (failures, error) => !isRefusal(error) && failures < 1,
        // React Query pauses requests while the computer is offline. The API
        // runs on this same computer, so it still answers
        networkMode: 'always',
      },
      mutations: { networkMode: 'always' },
    },
  });
}
