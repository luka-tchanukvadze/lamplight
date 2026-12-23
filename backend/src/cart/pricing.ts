// Pure functions, no database and no framework, so the money rules can be
// tested on their own. The quote and the order both use them, which is why the
// cart can never show a total that the order then disagrees with

export const FREE_SHIPPING_FROM_CENTS = 10_000;
export const SHIPPING_CENTS = 700;

export interface PricedLine {
  unitPriceCents: number;
  quantity: number;
}

export interface Totals {
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
}

export function lineTotal({ unitPriceCents, quantity }: PricedLine): number {
  return unitPriceCents * quantity;
}

export function calculateTotals(lines: PricedLine[]): Totals {
  const subtotalCents = lines.reduce((sum, line) => sum + lineTotal(line), 0);

  // An empty cart ships nothing, so it costs nothing
  const shipsFree =
    lines.length === 0 || subtotalCents >= FREE_SHIPPING_FROM_CENTS;
  const shippingCents = shipsFree ? 0 : SHIPPING_CENTS;

  return {
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
  };
}

// How much more to spend until shipping is free. Zero when it already is
export function freeShippingGap({ subtotalCents, shippingCents }: Totals) {
  return shippingCents === 0 ? 0 : FREE_SHIPPING_FROM_CENTS - subtotalCents;
}
