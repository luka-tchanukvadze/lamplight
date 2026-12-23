import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { Providers } from '@/components/providers';
import { changeItems } from '@/lib/cart-store';
import { fakeApi, lamp, quoteFor } from '@/test/fake-api';
import { CartDrawer } from './cart-drawer';

const openCart = async () => {
  const user = userEvent.setup();
  render(<CartDrawer />, { wrapper: Providers });
  await user.click(screen.getByRole('button', { name: /open cart/i }));

  return user;
};

describe('cart drawer', () => {
  beforeEach(() => changeItems(() => [{ productId: lamp.id, quantity: 1 }]));

  it('shows the totals the server calculated', async () => {
    fakeApi({
      'POST /cart/quote': ({ items }) => ({ body: quoteFor(items) }),
    });
    await openCart();

    expect(await screen.findByText('$50.03')).toBeInTheDocument();
    expect(screen.getByText('Free if you add $12.34')).toBeInTheDocument();
  });

  it('asks the server again when a quantity changes', async () => {
    fakeApi({
      'POST /cart/quote': ({ items }) => ({ body: quoteFor(items) }),
    });
    const user = await openCart();

    await user.click(await screen.findByRole('button', { name: 'One more Lamp' }));

    expect(await screen.findByText('$100.03')).toBeInTheDocument();
  });

  it('removes an item', async () => {
    fakeApi({
      'POST /cart/quote': ({ items }) => ({ body: quoteFor(items) }),
    });
    const user = await openCart();

    await user.click(await screen.findByRole('button', { name: 'Remove Lamp from cart' }));

    expect(screen.getByText('Nothing in here yet')).toBeInTheDocument();
  });

  it('offers to lower a quantity that is over the stock', async () => {
    changeItems(() => [{ productId: lamp.id, quantity: 5 }]);
    fakeApi({
      'POST /cart/quote': ({ items }) => ({ body: quoteFor(items) }),
    });
    const user = await openCart();

    expect(await screen.findByText(/only 3 left/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Change to 3' }));

    expect(screen.queryByText(/only 3 left/i)).not.toBeInTheDocument();
    expect(await screen.findByText('$150.03')).toBeInTheDocument();
  });

  it('offers a way out when the cart cannot be loaded', async () => {
    let isDown = true;
    fakeApi({
      'POST /cart/quote': ({ items }) =>
        isDown ? { status: 400, body: { message: 'Bad cart' } } : { body: quoteFor(items) },
    });
    const user = await openCart();

    expect(await screen.findByText(/bad cart/i)).toBeInTheDocument();
    expect(screen.queryByLabelText('Loading item')).not.toBeInTheDocument();

    isDown = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('$50.03')).toBeInTheDocument();
  });

  it('can empty a cart that cannot be loaded', async () => {
    fakeApi({ 'POST /cart/quote': () => ({ status: 400, body: { message: 'Bad cart' } }) });
    const user = await openCart();

    await user.click(await screen.findByRole('button', { name: 'empty the cart' }));

    expect(screen.getByText('Nothing in here yet')).toBeInTheDocument();
  });
});
