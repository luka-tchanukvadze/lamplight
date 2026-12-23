import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { cartStore, changeItems } from '@/lib/cart-store';
import { lamp } from '@/test/fake-api';
import { ProductCard } from './product-card';

const show = (stock: number) => render(<ProductCard product={{ ...lamp, stock }} eager={false} />);

describe('product card', () => {
  beforeEach(() => changeItems(() => []));

  it('adds to the cart, and stops at the stock', async () => {
    show(2);

    await userEvent.click(screen.getByRole('button', { name: 'Add Lamp to cart' }));
    const more = screen.getByRole('button', { name: 'One more Lamp' });
    await userEvent.click(more);

    expect(cartStore.get().items).toEqual([{ productId: lamp.id, quantity: 2 }]);
    expect(more).toBeDisabled();
  });

  it('cannot be added when it is sold out', () => {
    show(0);

    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled();
  });

  it.each([
    [1, 'Last one'],
    [3, '3 left'],
    [40, '40 in stock'],
  ])('with a stock of %i it says "%s"', (stock, label) => {
    show(stock);

    expect(screen.getByText(label)).toBeInTheDocument();
  });
});
