'use client';

import { ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, buttonStyles } from '@/components/ui/button';
import { Message } from '@/components/ui/message';
import { Notice } from '@/components/ui/notice';
import { Skeleton } from '@/components/ui/skeleton';
import { useCreateOrder, useQuote } from '@/hooks/queries';
import { useCart } from '@/hooks/use-cart';
import { useCheckout } from '@/hooks/use-checkout';
import { countItems } from '@/lib/cart';
import { dismissCheckout, isUnanswered, startCheckout } from '@/lib/checkout';
import { CartLines } from './cart-lines';
import { CartNotices } from './cart-notices';
import { Totals } from './totals';
import { UnansweredOrder } from './unanswered-order';

export function CheckoutView() {
  const router = useRouter();
  const cart = useCart();
  const checkout = useCheckout();
  const { data: quote, error, isPlaceholderData, refetch } = useQuote(cart.items);
  const createOrder = useCreateOrder();
  const [isRetry, setIsRetry] = useState(false);

  const send = () => {
    setIsRetry(isUnanswered(checkout));
    createOrder.mutate(startCheckout(), {
      onSuccess: (order) => {
        dismissCheckout();
        router.push(`/orders/${order.id}`);
      },
    });
  };

  // The cart is emptied while the next page is still loading. Without the
  // second check this page would say "your cart is empty" for a moment
  if (!cart.isReady || createOrder.isSuccess) return <CheckoutSkeleton />;

  // On the first try the cart stays, with a busy button. After that there is a
  // real doubt, and also after a reload or when another tab sent the order
  const isFirstTry = createOrder.isPending && !isRetry;

  if (isUnanswered(checkout) && !isFirstTry) {
    return (
      <UnansweredOrder
        count={countItems(checkout.items)}
        error={createOrder.error}
        isSending={createOrder.isPending}
        onRetry={send}
      />
    );
  }

  if (cart.items.length === 0) {
    return (
      <Message
        icon={ShoppingBag}
        title="Your cart is empty"
        action={
          <Link href="/#shop" className={buttonStyles()}>
            Go to the shop
          </Link>
        }
      >
        Pick something first, then come back here to order it.
      </Message>
    );
  }

  const isCurrent = !isPlaceholderData && !error;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_22rem] lg:gap-12">
      <section aria-label="Items">
        {(quote || !error) && <CartLines quote={quote} isUpdating={isPlaceholderData} />}
      </section>

      <section
        aria-label="Summary"
        className="space-y-5 rounded-tile border border-line bg-surface p-5 sm:p-6 lg:sticky lg:top-24"
      >
        {quote ? (
          <Totals {...quote} isUpdating={isPlaceholderData} />
        ) : (
          !error && <Skeleton className="h-24" />
        )}
        <CartNotices quote={quote} error={error} onRetry={() => void refetch()} />
        {checkout?.refusal && (
          <Notice tone="bad">Your order did not go through. {checkout.refusal}.</Notice>
        )}
        <Button
          className="w-full"
          loading={createOrder.isPending}
          disabled={!isCurrent || !quote?.canCheckout}
          onClick={send}
        >
          Place order
        </Button>
        <p className="text-xs text-ink-subtle">
          This is a demo shop. Nothing is charged and nothing is sent.
        </p>
      </section>
    </div>
  );
}

function CheckoutSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="grid gap-8 lg:grid-cols-[1fr_22rem] lg:gap-12"
    >
      <Skeleton className="h-64 rounded-tile" />
      <Skeleton className="h-56 rounded-tile" />
    </div>
  );
}
