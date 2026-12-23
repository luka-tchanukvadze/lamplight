'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type CartItem, isRefusal, type Order, type OrderStatus } from '@/lib/api';
import { type Checkout, recordOrder, recordRefusal } from '@/lib/checkout';
import { queryKeys } from '@/lib/query';

export function useProducts() {
  return useQuery({
    queryKey: queryKeys.products,
    queryFn: ({ signal }) => api.products(signal),
  });
}

// The cart is part of the key, so every change asks the server for new totals
// The previous answer stays on screen meanwhile, and the numbers do not flicker
export function useQuote(items: CartItem[], enabled = true) {
  return useQuery({
    queryKey: queryKeys.quote(items),
    queryFn: ({ signal }) => api.quote(items, signal),
    enabled: enabled && items.length > 0,
    placeholderData: keepPreviousData,
    // Always checked again when a cart opens, because stock moves
    staleTime: 0,
  });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: queryKeys.order(id),
    queryFn: ({ signal }) => api.order(id, signal),
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ items, key }: Checkout) => api.createOrder(items, key),
    // Here and not in mutate(), because callbacks given there are skipped when
    // the buyer has left the page before the answer comes
    onSuccess: (order, { key }) => {
      queryClient.setQueryData(queryKeys.order(order.id), order);
      recordOrder(key, order.id);
    },
    onError: (error, { key }) => {
      if (isRefusal(error)) recordRefusal(key, error.message);
      // Usually somebody else was faster, so look at the stock again
      void queryClient.invalidateQueries({ queryKey: queryKeys.quotes });
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: queryKeys.products }),
  });
}

export function useChangeOrderStatus(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (status: OrderStatus) => api.changeOrderStatus(id, status),
    onSuccess: (order: Order) => {
      queryClient.setQueryData(queryKeys.order(id), order);
      void queryClient.invalidateQueries({ queryKey: queryKeys.products });
    },
    // The order was changed somewhere else, so show what it really is now
    onError: () => void queryClient.invalidateQueries({ queryKey: queryKeys.order(id) }),
  });
}
