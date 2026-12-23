import { BadRequestException } from '@nestjs/common';

export const MAX_QUANTITY = 99;
export const MAX_LINES = 50;

export interface CartLine {
  productId: string;
  quantity: number;
}

// The same product twice becomes one line with both quantities, sorted by id
//
// The order of the result matters. Orders update stock line by line, and every
// update locks a row. If one order locked A then B while another locked B then
// A, each would wait for the other for ever. One fixed order rules that out
export function mergeLines(lines: CartLine[]): CartLine[] {
  const quantities = new Map<string, number>();

  for (const { productId, quantity } of lines) {
    // PostgreSQL returns ids in lower case, and a UUID is valid in either
    const id = productId.toLowerCase();
    quantities.set(id, (quantities.get(id) ?? 0) + quantity);
  }

  for (const quantity of quantities.values()) {
    // The DTO checks each line, this checks what the lines add up to
    if (quantity > MAX_QUANTITY) {
      throw new BadRequestException({
        code: 'QUANTITY_TOO_LARGE',
        message: `You can order at most ${MAX_QUANTITY} of one product`,
      });
    }
  }

  return [...quantities]
    .map(([productId, quantity]) => ({ productId, quantity }))
    .sort((a, b) => (a.productId < b.productId ? -1 : 1));
}
