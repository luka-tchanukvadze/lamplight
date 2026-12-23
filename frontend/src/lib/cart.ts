import type { CartItem } from './api';

// The cart rules as pure functions: a list goes in, a new list comes out
// There are no prices in here. The cart only remembers what and how many, and
// the server says what that costs

// The backend has the same limit and has the final word. This one only saves a
// request that would be refused
export const MAX_QUANTITY = 99;
export const MAX_LINES = 50;

// The same shape the backend accepts. One bad id would make it refuse the whole
// cart, so a looser check here would not help
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value);
}

const clamp = (quantity: number) => Math.min(Math.max(Math.trunc(quantity), 0), MAX_QUANTITY);

export function quantityOf(items: CartItem[], productId: string): number {
  return items.find((item) => item.productId === productId)?.quantity ?? 0;
}

export function countItems(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function removeItem(items: CartItem[], productId: string): CartItem[] {
  return items.filter((item) => item.productId !== productId);
}

// Setting zero removes the line, so a cart never holds an empty one
export function setQuantity(items: CartItem[], productId: string, quantity: number): CartItem[] {
  const next = clamp(quantity);
  if (next === 0) return removeItem(items, productId);

  // Replaced in place, so a line does not jump to the end when it changes
  if (items.some((item) => item.productId === productId)) {
    return items.map((item) =>
      item.productId === productId ? { productId, quantity: next } : item,
    );
  }

  return items.length < MAX_LINES ? [...items, { productId, quantity: next }] : items;
}

export function addItem(items: CartItem[], productId: string, quantity = 1): CartItem[] {
  return setQuantity(items, productId, quantityOf(items, productId) + quantity);
}

// What is left of the cart after an order. More of a product may have been added
// while the order was on its way, and that part stays
export function subtractItems(items: CartItem[], ordered: CartItem[]): CartItem[] {
  return ordered.reduce(
    (rest, { productId, quantity }) =>
      setQuantity(rest, productId, quantityOf(rest, productId) - quantity),
    items,
  );
}

// localStorage can hold anything: an older version of this app, or something a
// person typed in the dev tools. Bad lines are dropped rather than trusted
export function parseItems(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return [];

  return value.reduce<CartItem[]>((items, line: Partial<CartItem> | null) => {
    const { productId, quantity } = line ?? {};
    const valid = isUuid(productId) && Number.isInteger(quantity) && quantity! > 0;

    return valid ? addItem(items, productId.toLowerCase(), quantity) : items;
  }, []);
}
