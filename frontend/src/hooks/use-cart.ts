'use client';

import { useSyncExternalStore } from 'react';
import type { CartItem } from '@/lib/api';
import { addItem, countItems, removeItem, setQuantity } from '@/lib/cart';
import { cartStore, changeItems } from '@/lib/cart-store';
import { dismissRefusal } from '@/lib/checkout';

const NO_ITEMS: CartItem[] = [];

function edit(change: (items: CartItem[]) => CartItem[]): void {
  changeItems(change);
  dismissRefusal();
}

// Outside the hook, so they are the same functions on every render
const actions = {
  add: (productId: string) => edit((items) => addItem(items, productId)),
  setQuantity: (productId: string, quantity: number) =>
    edit((items) => setQuantity(items, productId, quantity)),
  remove: (productId: string) => edit((items) => removeItem(items, productId)),
  removeMany: (productIds: string[]) =>
    edit((items) => items.filter((item) => !productIds.includes(item.productId))),
  clear: () => edit(() => []),
};

export function useCart() {
  // The server cannot see localStorage, so there the cart is null, "not known
  // yet". That is different from empty, and pages show a placeholder for it
  const cart = useSyncExternalStore(cartStore.subscribe, cartStore.get, () => null);
  const items = cart?.items ?? NO_ITEMS;

  return { items, count: countItems(items), isReady: cart !== null, ...actions };
}
