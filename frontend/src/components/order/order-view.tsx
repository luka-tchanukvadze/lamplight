'use client';

import { PlugZap, SearchX } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { Totals } from '@/components/cart/totals';
import { Button, buttonStyles } from '@/components/ui/button';
import { Message } from '@/components/ui/message';
import { Skeleton } from '@/components/ui/skeleton';
import { useOrder } from '@/hooks/queries';
import { ApiError, type Order, type OrderStatus } from '@/lib/api';
import { formatDate, formatMoney } from '@/lib/format';
import { OrderActions } from './order-actions';
import { StatusBadge } from './status-badge';

const headings: Record<OrderStatus, { title: string; text: string }> = {
  PENDING: {
    title: 'Your order is in',
    text: 'The items are set aside for you. There is no real payment here, so you can play the bank and mark it as paid yourself.',
  },
  PAID: {
    title: 'Paid, thank you',
    text: 'That is the whole journey. In a real shop, somebody would be packing this now.',
  },
  CANCELLED: {
    title: 'This order was cancelled',
    text: 'Everything in it is back on the shelf for the next person.',
  },
};

export function OrderView({ id }: { id: string }) {
  const { data: order, error, isFetching, refetch } = useOrder(id);

  if (order) return <OrderReceipt order={order} />;

  // 400 is an id that is not even a valid one. For a visitor that is the same
  if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
    return (
      <Message
        icon={SearchX}
        title="We cannot find that order"
        action={
          <Link href="/" className={buttonStyles()}>
            Back to the shop
          </Link>
        }
      >
        Check the address. It should end with the full order number.
      </Message>
    );
  }

  if (error) {
    return (
      <Message
        icon={PlugZap}
        title="We could not load your order"
        action={
          <Button loading={isFetching} onClick={() => void refetch()}>
            Try again
          </Button>
        }
      >
        {error.message}
      </Message>
    );
  }

  return (
    <div role="status" aria-label="Loading order" className="grid gap-10 lg:grid-cols-2">
      <Skeleton className="h-48 rounded-tile" />
      <Skeleton className="h-96 rounded-tile" />
    </div>
  );
}

function OrderReceipt({ order }: { order: Order }) {
  const { title, text } = headings[order.status];

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1fr_26rem] lg:gap-16">
      <section className="space-y-6">
        <StatusBadge status={order.status} />
        <div>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
          <p className="mt-4 max-w-md text-ink-muted">{text}</p>
        </div>
        {/* A new status starts fresh, without the message of an earlier failure */}
        <OrderActions key={order.status} order={order} />
        <Link
          href="/#shop"
          className="inline-block py-2 text-sm font-semibold underline underline-offset-4"
        >
          Back to the shop
        </Link>
      </section>

      <section aria-label="Receipt" className="receipt bg-surface px-5 pt-6 pb-10 sm:px-7">
        <dl className="space-y-3 border-b border-dashed border-line-strong pb-5 text-sm">
          <div>
            <dt className="text-ink-subtle">Order number</dt>
            <dd className="font-medium break-all">{order.id}</dd>
          </div>
          <div>
            <dt className="text-ink-subtle">Placed</dt>
            <dd className="font-medium">{formatDate(order.createdAt)}</dd>
          </div>
        </dl>

        <ul className="space-y-4 border-b border-dashed border-line-strong py-5">
          {order.items.map((item) => (
            <li key={item.productId} className="flex items-center gap-4 text-sm">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-well bg-surface-raised">
                <Image src={item.imageUrl} alt="" fill sizes="56px" className="object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{item.name}</p>
                <p className="text-ink-subtle tabular-nums">
                  {item.quantity} x {formatMoney(item.unitPriceCents)}
                </p>
              </div>
              <p className="font-semibold tabular-nums">{formatMoney(item.lineTotalCents)}</p>
            </li>
          ))}
        </ul>

        <div className="pt-5">
          <Totals {...order} />
        </div>
      </section>
    </div>
  );
}
