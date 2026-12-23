import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CheckoutNotice } from '@/components/layout/checkout-notice';
import { Providers } from '@/components/providers';
import type { CartItem } from '@/lib/api';
import { cartStore, changeItems } from '@/lib/cart-store';
import { checkoutStore } from '@/lib/checkout';
import { fakeApi, lamp, mug, ORDER_ID, orderWith, quoteFor } from '@/test/fake-api';
import { CheckoutView } from './checkout-view';

const navigation = vi.hoisted(() => ({ push: vi.fn(), pathname: '/checkout' }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: navigation.push }),
  usePathname: () => navigation.pathname,
}));

const placeOrder = async () => {
  const button = await screen.findByRole('button', { name: 'Place order' });
  await waitFor(() => expect(button).toBeEnabled());
  await userEvent.click(button);
};

// The notice sits in the header, on every page
const openPage = (page = <CheckoutView />) =>
  render(
    <>
      <CheckoutNotice />
      {page}
    </>,
    { wrapper: Providers },
  );

const created = { status: 201, body: orderWith('PENDING') };
const quote = ({ items }: { items: CartItem[] }) => ({ body: quoteFor(items) });

describe('checkout', () => {
  beforeEach(() => {
    navigation.push.mockReset();
    navigation.pathname = '/checkout';
    localStorage.clear();
    changeItems(() => [{ productId: lamp.id, quantity: 2 }]);
  });

  it('sends ids, quantities and a key, then opens the order', async () => {
    const sent: { body: unknown; key: string | null }[] = [];
    fakeApi({
      'POST /cart/quote': quote,
      'POST /orders': (body, headers) => {
        sent.push({ body, key: headers.get('idempotency-key') });
        return created;
      },
    });
    openPage();

    await placeOrder();

    await waitFor(() => expect(navigation.push).toHaveBeenCalledWith(`/orders/${ORDER_ID}`));
    // Exactly this, so no price ever leaves the browser
    expect(sent).toEqual([
      {
        body: { items: [{ productId: lamp.id, quantity: 2 }] },
        key: expect.stringMatching(/^[0-9a-f-]{36}$/) as string,
      },
    ]);
    expect(cartStore.get().items).toEqual([]);
    expect(checkoutStore.get()).toBeNull();
  });

  it('does not price the cart again after it was ordered', async () => {
    const quoted = vi.fn(quote);
    fakeApi({ 'POST /cart/quote': quoted, 'POST /orders': () => created });
    openPage();

    await placeOrder();
    await waitFor(() => expect(navigation.push).toHaveBeenCalled());

    expect(quoted).toHaveBeenCalledOnce();
  });

  describe('when the order is refused', () => {
    const refuseOnce = () => {
      let stock = 3;
      fakeApi({
        'POST /cart/quote': ({ items }) => ({
          body: quoteFor(items, [{ ...lamp, stock }, mug]),
        }),
        'POST /orders': () => {
          stock = 1;
          return {
            status: 409,
            body: { code: 'INSUFFICIENT_STOCK', message: 'Not enough stock for Lamp' },
          };
        },
      });
    };

    it('keeps the cart and explains that somebody else was faster', async () => {
      refuseOnce();
      openPage();

      await placeOrder();

      expect(await screen.findByText(/not enough stock for lamp/i)).toBeInTheDocument();
      expect(await screen.findByText(/only 1 left/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Place order' })).toBeDisabled();
      expect(cartStore.get().items).toHaveLength(1);
      expect(navigation.push).not.toHaveBeenCalled();
    });

    it('drops the message when the cart is corrected', async () => {
      refuseOnce();
      openPage();
      await placeOrder();

      await userEvent.click(await screen.findByRole('button', { name: 'Change to 1' }));

      expect(screen.queryByText(/not enough stock/i)).not.toBeInTheDocument();
      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Place order' })).toBeEnabled(),
      );
    });
  });

  describe('when the answer gets lost', () => {
    // The first order arrives and takes the last lamps, but the answer does not
    // come back. The same key then finds that order, as in the real backend
    const loseFirstAnswer = () => {
      const sent: string[] = [];
      let stock = 2;
      fakeApi({
        'POST /cart/quote': ({ items }) => ({
          body: quoteFor(items, [{ ...lamp, stock }, mug]),
        }),
        'POST /orders': (body, headers) => {
          sent.push(`${headers.get('idempotency-key')} ${JSON.stringify(body)}`);
          stock = 0;
          if (sent.length === 1) throw new TypeError('Failed to fetch');
          return created;
        },
      });

      return sent;
    };

    it('offers to send the same order again, even though it is sold out now', async () => {
      const sent = loseFirstAnswer();
      openPage();
      await placeOrder();

      expect(await screen.findByText('Your order has no answer yet')).toBeInTheDocument();
      expect(screen.queryByText(/sold out/i)).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

      await waitFor(() => expect(navigation.push).toHaveBeenCalledWith(`/orders/${ORDER_ID}`));
      expect(sent).toHaveLength(2);
      expect(sent[1]).toBe(sent[0]);
      expect(cartStore.get().items).toEqual([]);
    });

    it('still offers it after a reload and after the cart was changed', async () => {
      const sent = loseFirstAnswer();
      const page = openPage();
      await placeOrder();
      await screen.findByText('Your order has no answer yet');

      page.unmount();
      changeItems(() => [{ productId: mug.id, quantity: 1 }]);
      openPage();
      await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));

      await waitFor(() => expect(navigation.push).toHaveBeenCalledWith(`/orders/${ORDER_ID}`));
      expect(sent[1]).toBe(sent[0]);
      expect(cartStore.get().items).toEqual([{ productId: mug.id, quantity: 1 }]);
    });

    it('treats a server error the same way, because the order may be saved', async () => {
      fakeApi({
        'POST /cart/quote': quote,
        'POST /orders': () => ({ status: 500, body: { message: 'Internal server error' } }),
      });
      openPage();
      await placeOrder();

      expect(await screen.findByText('Your order has no answer yet')).toBeInTheDocument();
    });
  });

  describe('while the order is on its way', () => {
    const answerLater = () => {
      const { promise, resolve } = Promise.withResolvers<{ status: number; body: unknown }>();
      fakeApi({ 'POST /cart/quote': quote, 'POST /orders': () => promise });

      return (reply: { status: number; body: unknown }) => act(async () => resolve(reply));
    };

    it('keeps what another tab adds to the cart', async () => {
      const answer = answerLater();
      openPage();
      await placeOrder();

      const added = {
        items: [
          { productId: lamp.id, quantity: 3 },
          { productId: mug.id, quantity: 1 },
        ],
        key: crypto.randomUUID(),
      };
      localStorage.setItem('mini-checkout.cart', JSON.stringify(added));
      act(() => {
        window.dispatchEvent(new StorageEvent('storage', { key: 'mini-checkout.cart' }));
      });
      await answer(created);

      await waitFor(() => expect(navigation.push).toHaveBeenCalled());
      expect(cartStore.get().items).toEqual([
        { productId: lamp.id, quantity: 1 },
        { productId: mug.id, quantity: 1 },
      ]);
    });

    // Only the page changes. The header and the Providers around it stay, as they
    // do in the real layout
    const leaveCheckout = (page: ReturnType<typeof render>) => {
      navigation.pathname = '/';
      page.rerender(
        <>
          <CheckoutNotice />
          <p>The shop</p>
        </>,
      );
    };

    it('finishes after the buyer left the page, and tells them', async () => {
      const answer = answerLater();
      const page = openPage();
      await placeOrder();
      leaveCheckout(page);
      expect(screen.getByText(/still waiting to hear/i)).toBeInTheDocument();

      await answer(created);

      expect(await screen.findByText(/your order went through/i)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'See your order' })).toHaveAttribute(
        'href',
        `/orders/${ORDER_ID}`,
      );
      expect(cartStore.get().items).toEqual([]);
      // Nobody is pulled away from the page they went to
      expect(navigation.push).not.toHaveBeenCalled();

      await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
      expect(screen.queryByText(/your order went through/i)).not.toBeInTheDocument();
    });

    it('also tells a buyer who left that the order was refused', async () => {
      const answer = answerLater();
      const page = openPage();
      await placeOrder();
      leaveCheckout(page);

      await answer({ status: 409, body: { message: 'Not enough stock for Lamp' } });

      expect(await screen.findByText(/did not go through/i)).toBeInTheDocument();
      expect(cartStore.get().items).toHaveLength(1);
    });
  });

  it('has nothing to order when the cart is empty', () => {
    changeItems(() => []);
    openPage();

    expect(screen.getByText('Your cart is empty')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Place order' })).not.toBeInTheDocument();
  });
});
