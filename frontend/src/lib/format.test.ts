import { expect, it } from 'vitest';
import { formatMoney } from './format';

it.each([
  [0, '$0.00'],
  [5, '$0.05'],
  [1999, '$19.99'],
  [123456, '$1,234.56'],
])('shows %i cents as %s', (cents, text) => {
  expect(formatMoney(cents)).toBe(text);
});
