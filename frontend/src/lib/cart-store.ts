import type { CartItem } from './api';
import { isUuid, parseItems } from './cart';
import { storedValue } from './stored-value';

export interface Cart {
  items: CartItem[];
  // The idempotency key of the order this cart will become. It is made when the
  // cart changes and not when the button is pressed: two tabs that order at the
  // same moment then already share it, and the server makes one order
  key: string;
}

export const cartStore = storedValue<Cart>('mini-checkout.cart', parseCart);

// A different cart is a different order, so every change brings a new key
export function changeItems(change: (items: CartItem[]) => CartItem[]): void {
  cartStore.update((cart) => {
    const items = change(cart.items);

    return items === cart.items ? cart : { items, key: crypto.randomUUID() };
  });
}

function parseCart(saved: unknown): Cart {
  const { items, key } = (saved ?? {}) as Partial<Record<string, unknown>>;

  return { items: parseItems(items), key: isUuid(key) ? key : crypto.randomUUID() };
}
