import { describe, expect, it } from 'vitest';
import {
  addItem,
  countItems,
  MAX_LINES,
  MAX_QUANTITY,
  parseItems,
  quantityOf,
  removeItem,
  setQuantity,
  subtractItems,
} from './cart';

const cart = [
  { productId: 'lamp', quantity: 1 },
  { productId: 'mug', quantity: 2 },
];

describe('cart', () => {
  it('adds a new product at the end', () => {
    expect(addItem(cart, 'pen')).toEqual([...cart, { productId: 'pen', quantity: 1 }]);
  });

  it('adds to the line that is already there', () => {
    expect(addItem(cart, 'lamp', 2)).toEqual([
      { productId: 'lamp', quantity: 3 },
      { productId: 'mug', quantity: 2 },
    ]);
  });

  it('updates a quantity without moving the line', () => {
    expect(setQuantity(cart, 'lamp', 5)[0]).toEqual({ productId: 'lamp', quantity: 5 });
  });

  it('removes a product', () => {
    expect(removeItem(cart, 'lamp')).toEqual([{ productId: 'mug', quantity: 2 }]);
  });

  it.each([0, -3])('removes the line when its quantity becomes %i', (quantity) => {
    expect(setQuantity(cart, 'lamp', quantity)).toEqual([{ productId: 'mug', quantity: 2 }]);
  });

  it('never goes over the maximum', () => {
    expect(quantityOf(setQuantity(cart, 'lamp', 5000), 'lamp')).toBe(MAX_QUANTITY);
  });

  it('counts pieces and not lines', () => {
    expect(countItems(cart)).toBe(3);
    expect(countItems([])).toBe(0);
  });

  it('does not change the cart it was given', () => {
    const before = structuredClone(cart);
    addItem(cart, 'lamp');
    setQuantity(cart, 'mug', 9);
    removeItem(cart, 'mug');

    expect(cart).toEqual(before);
  });
});

describe('subtractItems', () => {
  it.each([
    ['removes what was ordered', 2, 2, undefined],
    ['keeps what was added since', 5, 2, 3],
    ['does not go below zero when the line was lowered', 1, 2, undefined],
  ])('%s', (_name, inCart, ordered, left) => {
    const rest = subtractItems(
      [{ productId: 'lamp', quantity: inCart }],
      [
        { productId: 'lamp', quantity: ordered },
        { productId: 'gone', quantity: 1 },
      ],
    );

    expect(rest).toEqual(left ? [{ productId: 'lamp', quantity: left }] : []);
  });
});

describe('parseItems', () => {
  const LAMP = 'aaaaaaaa-0000-4000-8000-000000000001';

  it('keeps good lines and drops broken ones', () => {
    const saved = [
      { productId: LAMP, quantity: 2 },
      { productId: LAMP, quantity: -1 },
      { productId: LAMP, quantity: 1.5 },
      { productId: 'lamp', quantity: 1 },
      { productId: 7, quantity: 1 },
      { quantity: 1 },
      null,
      'text',
    ];

    expect(parseItems(saved)).toEqual([{ productId: LAMP, quantity: 2 }]);
  });

  it('reads an id in upper case as the same product', () => {
    const saved = [
      { productId: LAMP, quantity: 1 },
      { productId: LAMP.toUpperCase(), quantity: 1 },
    ];

    expect(parseItems(saved)).toEqual([{ productId: LAMP, quantity: 2 }]);
  });

  it('stops at the number of lines the server accepts', () => {
    const saved = Array.from({ length: MAX_LINES + 5 }, () => ({
      productId: crypto.randomUUID(),
      quantity: 1,
    }));

    expect(parseItems(saved)).toHaveLength(MAX_LINES);
  });

  it.each([undefined, null, 'text', { a: 1 }])('reads %j as an empty cart', (value) => {
    expect(parseItems(value)).toEqual([]);
  });
});
