import { BadRequestException } from '@nestjs/common';
import { MAX_QUANTITY, mergeLines } from './cart-lines';

const A = 'aaaaaaaa-0000-4000-8000-000000000000';
const B = 'bbbbbbbb-0000-4000-8000-000000000000';

describe('mergeLines', () => {
  it('adds up lines for the same product', () => {
    expect(
      mergeLines([
        { productId: A, quantity: 1 },
        { productId: A, quantity: 2 },
      ]),
    ).toEqual([{ productId: A, quantity: 3 }]);
  });

  it('treats an upper case id as the same product', () => {
    expect(
      mergeLines([
        { productId: A, quantity: 1 },
        { productId: A.toUpperCase(), quantity: 1 },
      ]),
    ).toEqual([{ productId: A, quantity: 2 }]);
  });

  it('always returns the same order, whatever order came in', () => {
    const forwards = [
      { productId: A, quantity: 1 },
      { productId: B, quantity: 1 },
    ];

    expect(mergeLines(forwards.toReversed())).toEqual(forwards);
  });

  it('refuses split lines that add up to more than the maximum', () => {
    expect(() =>
      mergeLines([
        { productId: A, quantity: MAX_QUANTITY },
        { productId: A, quantity: 1 },
      ]),
    ).toThrow(BadRequestException);
  });
});
