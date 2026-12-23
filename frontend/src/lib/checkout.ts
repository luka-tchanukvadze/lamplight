import type { CartItem } from './api';
import { isUuid, parseItems, subtractItems } from './cart';
import { cartStore, changeItems } from './cart-store';
import { storedValue } from './stored-value';

// The last order this browser sent, saved before it is sent
//
// An answer can get lost on the way: the order is in the database, and the
// browser does not know. Sending the same items with the same key again gives
// that order back, so both are kept until there is an answer, also across a
// reload

export interface Checkout {
  // Sent as the idempotency key, so the same checkout can never be two orders
  key: string;
  items: CartItem[];
  // What the server said. With neither of them there is no answer yet
  orderId?: string;
  refusal?: string;
}

export const checkoutStore = storedValue<Checkout | null>('mini-checkout.checkout', parseCheckout);

export function isUnanswered(checkout: Checkout | null): checkout is Checkout {
  return checkout !== null && !checkout.orderId && !checkout.refusal;
}

// A checkout without an answer is sent again exactly as it was, whatever the
// cart looks like now. Anything else is a new order with the key of the cart
export function startCheckout(): Checkout {
  const last = checkoutStore.get();
  if (isUnanswered(last)) return last;

  const { key, items } = cartStore.get();
  const checkout = { key, items };
  checkoutStore.update(() => checkout);

  return checkout;
}

// Takes what was ordered out of the cart, and leaves what was added meanwhile
export function recordOrder(key: string, orderId: string): void {
  const checkout = checkoutStore.get();
  // Two tabs can get the same answer, and the cart must change only once
  if (checkout?.key !== key || !isUnanswered(checkout)) return;

  changeItems((items) => subtractItems(items, checkout.items));
  checkoutStore.update(() => ({ ...checkout, orderId }));
}

export function recordRefusal(key: string, refusal: string): void {
  checkoutStore.update((checkout) =>
    checkout?.key === key && isUnanswered(checkout) ? { ...checkout, refusal } : checkout,
  );
}

// The buyer has seen the answer
export function dismissCheckout(): void {
  checkoutStore.update((checkout) => (isUnanswered(checkout) ? checkout : null));
}

// A refusal is about the cart as it was, so it goes when the cart changes
export function dismissRefusal(): void {
  checkoutStore.update((checkout) => (checkout?.refusal ? null : checkout));
}

function parseCheckout(saved: unknown): Checkout | null {
  const { key, items, orderId, refusal } = (saved ?? {}) as Partial<Record<string, unknown>>;
  const lines = parseItems(items);
  if (!isUuid(key) || lines.length === 0) return null;

  return {
    key,
    items: lines,
    ...(isUuid(orderId) && { orderId }),
    ...(typeof refusal === 'string' && { refusal }),
  };
}
