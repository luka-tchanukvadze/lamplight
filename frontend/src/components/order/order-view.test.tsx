import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Providers } from '@/components/providers';
import { fakeApi, ORDER_ID, orderWith } from '@/test/fake-api';
import { OrderView } from './order-view';

const GET = `GET /orders/${ORDER_ID}`;
const PATCH = `PATCH /orders/${ORDER_ID}/status`;

const openOrder = () => render(<OrderView id={ORDER_ID} />, { wrapper: Providers });

describe('order page', () => {
  it('shows the receipt and marks the order as paid', async () => {
    fakeApi({
      [GET]: () => ({ body: orderWith('PENDING') }),
      [PATCH]: ({ status }) => ({ body: orderWith(status) }),
    });
    openOrder();

    expect(await screen.findByText('Waiting for payment')).toBeInTheDocument();
    expect(screen.getByText('$57.00')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Mark as paid' }));

    expect(await screen.findByText('Paid, thank you')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mark as paid' })).not.toBeInTheDocument();
  });

  it('locks both buttons while the order is being cancelled', async () => {
    let answer = () => {};
    const answered = new Promise<void>((resolve) => {
      answer = resolve;
    });
    fakeApi({
      [GET]: () => ({ body: orderWith('PENDING') }),
      [PATCH]: async ({ status }) => {
        await answered;
        return { body: orderWith(status) };
      },
    });
    openOrder();

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel order' }));
    await userEvent.click(screen.getByRole('button', { name: 'Yes, cancel it' }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Yes, cancel it' })).toBeDisabled(),
    );
    expect(screen.getByRole('button', { name: 'Keep the order' })).toBeDisabled();

    answer();
    expect(await screen.findByText('This order was cancelled')).toBeInTheDocument();
  });

  it('shows what the order really is when a change was refused', async () => {
    let status: 'PENDING' | 'CANCELLED' = 'PENDING';
    fakeApi({
      [GET]: () => ({ body: orderWith(status) }),
      [PATCH]: () => {
        // Somebody cancelled it in another window
        status = 'CANCELLED';
        return { status: 409, body: { message: 'An order that is CANCELLED cannot become PAID' } };
      },
    });
    openOrder();

    await userEvent.click(await screen.findByRole('button', { name: 'Mark as paid' }));

    expect(await screen.findByText('This order was cancelled')).toBeInTheDocument();
  });

  it('says so when the order does not exist', async () => {
    fakeApi({ [GET]: () => ({ status: 404, body: { message: 'Order not found' } }) });
    openOrder();

    expect(await screen.findByText('We cannot find that order')).toBeInTheDocument();
  });
});
