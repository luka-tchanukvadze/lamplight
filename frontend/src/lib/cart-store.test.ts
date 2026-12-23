import { beforeEach, describe, expect, it, vi } from 'vitest';

const KEY = 'mini-checkout.cart';
const LAMP = 'aaaaaaaa-0000-4000-8000-000000000001';
const MUG = 'aaaaaaaa-0000-4000-8000-000000000002';

// A fresh import has nothing in memory, like a page after a reload
async function loadStore() {
  vi.resetModules();

  const { cartStore, changeItems } = await import('./cart-store');

  return { ...cartStore, change: changeItems, items: () => cartStore.get().items };
}

describe('cart store', () => {
  beforeEach(() => localStorage.clear());

  it('still has the cart after a reload', async () => {
    const before = await loadStore();
    before.change(() => [{ productId: LAMP, quantity: 2 }]);

    const after = await loadStore();

    expect(after.items()).toEqual([{ productId: LAMP, quantity: 2 }]);
  });

  it('starts empty when the saved cart is damaged', async () => {
    localStorage.setItem(KEY, '{not json');

    expect((await loadStore()).items()).toEqual([]);
  });

  it('gives React the same object until something changes', async () => {
    const store = await loadStore();
    store.change(() => [{ productId: LAMP, quantity: 1 }]);

    expect(store.get()).toBe(store.get());
  });

  // Two tabs that press the button at the same moment must send the same key
  it('gives every tab the same key for the same cart, and a new one after a change', async () => {
    const first = await loadStore();
    first.change(() => [{ productId: LAMP, quantity: 1 }]);
    const second = await loadStore();
    const { key } = first.get();

    expect(second.get().key).toBe(key);

    second.change((items) => items);
    expect(second.get().key).toBe(key);

    second.change(() => [{ productId: LAMP, quantity: 2 }]);
    expect(second.get().key).not.toBe(key);
    expect(first.get().key).toBe(second.get().key);
  });

  it('tells React about a change in another tab', async () => {
    const store = await loadStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    localStorage.setItem(KEY, JSON.stringify({ items: [{ productId: MUG, quantity: 1 }] }));
    window.dispatchEvent(new StorageEvent('storage', { key: KEY }));

    expect(listener).toHaveBeenCalledOnce();
    expect(store.items()).toEqual([{ productId: MUG, quantity: 1 }]);
    unsubscribe();
  });

  it('does not overwrite what another tab has just saved', async () => {
    const store = await loadStore();
    store.change(() => [{ productId: LAMP, quantity: 1 }]);

    // Saved by the other tab, and its event has not arrived here yet
    localStorage.setItem(
      KEY,
      JSON.stringify({ items: [...store.items(), { productId: MUG, quantity: 1 }] }),
    );
    store.change((items) => items.filter((item) => item.productId !== LAMP));

    expect(store.items()).toEqual([{ productId: MUG, quantity: 1 }]);
  });

  it('keeps working in memory when the storage is full', async () => {
    const store = await loadStore();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });

    store.change(() => [{ productId: LAMP, quantity: 1 }]);

    expect(store.items()).toEqual([{ productId: LAMP, quantity: 1 }]);
  });
});
