'use client';

import { useSyncExternalStore } from 'react';
import { checkoutStore } from '@/lib/checkout';

export function useCheckout() {
  return useSyncExternalStore(checkoutStore.subscribe, checkoutStore.get, () => null);
}
