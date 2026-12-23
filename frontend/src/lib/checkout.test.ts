import { beforeEach, describe, expect, it } from 'vitest';
import { cartStore, changeItems } from './cart-store';
import {
  checkoutStore,
  dismissCheckout,
  dismissRefusal,
  recordOrder,
  recordRefusal,
  startCheckout,
} from './checkout';

const LAMP = 'aaaaaaaa-0000-4000-8000-000000000001';
const MUG = 'aaaaaaaa-0000-4000-8000-000000000002';
const ORDER = 'bbbbbbbb-0000-4000-8000-000000000001';

describe('checkout', () => {
  beforeEach(() => {
    localStorage.clear();
    changeItems(() => [{ productId: LAMP, quantity: 1 }]);
  });

  it('sends the same items with the same key until there is an answer', () => {
    const first = startCheckout();
    changeItems(() => [{ productId: MUG, quantity: 5 }]);

    expect(startCheckout()).toEqual(first);
  });

  it('sends the cart as it is now after a refusal', () => {
    const first = startCheckout();
    recordRefusal(first.key, 'Not enough stock');
    changeItems(() => [{ productId: MUG, quantity: 5 }]);

    expect(startCheckout()).toEqual({
      key: expect.not.stringMatching(first.key) as string,
      items: [{ productId: MUG, quantity: 5 }],
    });
  });

  it('uses a new key after an order, also for the same products', () => {
    const { key } = startCheckout();
    recordOrder(key, ORDER);
    changeItems(() => [{ productId: LAMP, quantity: 1 }]);

    expect(startCheckout().key).not.toBe(key);
  });

  it('keeps what was added while the order was on its way', () => {
    const { key } = startCheckout();
    changeItems(() => [
      { productId: LAMP, quantity: 3 },
      { productId: MUG, quantity: 1 },
    ]);

    recordOrder(key, ORDER);

    expect(cartStore.get().items).toEqual([
      { productId: LAMP, quantity: 2 },
      { productId: MUG, quantity: 1 },
    ]);
  });

  it('changes the cart once when two tabs get the same answer', () => {
    const { key } = startCheckout();
    changeItems(() => [{ productId: LAMP, quantity: 3 }]);

    recordOrder(key, ORDER);
    recordOrder(key, ORDER);

    expect(cartStore.get().items).toEqual([{ productId: LAMP, quantity: 2 }]);
  });

  it('can only be dismissed when there is an answer', () => {
    const { key } = startCheckout();
    dismissCheckout();
    dismissRefusal();
    expect(checkoutStore.get()?.key).toBe(key);

    recordOrder(key, ORDER);
    dismissCheckout();
    expect(checkoutStore.get()).toBeNull();
  });

  it.each([
    ['a key that is not a UUID', { key: 'abc', items: [{ productId: LAMP, quantity: 1 }] }],
    ['no usable items', { key: ORDER, items: [{ productId: 'abc', quantity: 1 }] }],
    ['something else', 'text'],
  ])('ignores a saved checkout with %s', (_name, saved) => {
    localStorage.setItem('mini-checkout.checkout', JSON.stringify(saved));

    expect(checkoutStore.get()).toBeNull();
  });
});
