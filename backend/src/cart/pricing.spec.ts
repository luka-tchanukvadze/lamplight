import {
  calculateTotals,
  FREE_SHIPPING_FROM_CENTS,
  freeShippingGap,
  lineTotal,
  SHIPPING_CENTS,
} from './pricing';

describe('pricing', () => {
  it('multiplies the unit price by the quantity', () => {
    expect(lineTotal({ unitPriceCents: 1999, quantity: 3 })).toBe(5997);
  });

  it('adds up the lines and charges shipping on a small order', () => {
    const totals = calculateTotals([
      { unitPriceCents: 1999, quantity: 2 },
      { unitPriceCents: 500, quantity: 1 },
    ]);

    expect(totals).toEqual({
      subtotalCents: 4498,
      shippingCents: SHIPPING_CENTS,
      totalCents: 4498 + SHIPPING_CENTS,
    });
  });

  it('ships free from the threshold, and not one cent earlier', () => {
    const at = (unitPriceCents: number) =>
      calculateTotals([{ unitPriceCents, quantity: 1 }]).shippingCents;

    expect(at(FREE_SHIPPING_FROM_CENTS - 1)).toBe(SHIPPING_CENTS);
    expect(at(FREE_SHIPPING_FROM_CENTS)).toBe(0);
  });

  it('knows how far away free shipping is', () => {
    const gapAt = (unitPriceCents: number) =>
      freeShippingGap(calculateTotals([{ unitPriceCents, quantity: 1 }]));

    expect(gapAt(8900)).toBe(1100);
    expect(gapAt(FREE_SHIPPING_FROM_CENTS)).toBe(0);
    expect(freeShippingGap(calculateTotals([]))).toBe(0);
  });

  it('charges nothing for an empty cart', () => {
    expect(calculateTotals([])).toEqual({
      subtotalCents: 0,
      shippingCents: 0,
      totalCents: 0,
    });
  });

  // 0.1 + 0.2 is 0.30000000000000004 in floats. In cents it is just 30
  it('stays exact where floats would not', () => {
    const { subtotalCents } = calculateTotals([
      { unitPriceCents: 10, quantity: 1 },
      { unitPriceCents: 20, quantity: 1 },
    ]);

    expect(subtotalCents).toBe(30);
  });
});
