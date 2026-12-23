'use client';

import { X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCheckout } from '@/hooks/use-checkout';
import { dismissCheckout } from '@/lib/checkout';

// For a buyer who left the checkout page before the answer came, or reloaded it
export function CheckoutNotice() {
  const checkout = useCheckout();
  const isOnCheckoutPage = usePathname() === '/checkout';

  if (!checkout) return null;
  // The checkout page itself shows everything but an order that went through
  if (isOnCheckoutPage && !checkout.orderId) return null;

  const { orderId, refusal } = checkout;

  return (
    <div role="status" className="border-t border-line bg-surface-raised">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-1.5 text-sm sm:px-8">
        <p className="min-w-0 flex-1">
          {orderId && 'Your order went through.'}
          {refusal && `Your order did not go through. ${refusal}.`}
          {!orderId && !refusal && 'Still waiting to hear about your order.'}{' '}
          <Link
            href={orderId ? `/orders/${orderId}` : '/checkout'}
            onClick={dismissCheckout}
            className="inline-block py-2 font-semibold underline underline-offset-4"
          >
            {orderId ? 'See your order' : 'Go to checkout'}
          </Link>
        </p>
        {(orderId || refusal) && (
          <button
            type="button"
            aria-label="Dismiss"
            onClick={dismissCheckout}
            className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-surface"
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}
