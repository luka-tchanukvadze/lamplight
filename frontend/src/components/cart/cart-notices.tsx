'use client';

import { Notice } from '@/components/ui/notice';
import { useCart } from '@/hooks/use-cart';
import type { Quote } from '@/lib/api';

interface CartNoticesProps {
  quote: Quote | undefined;
  error: Error | null;
  onRetry: () => void;
}

const link = 'underline underline-offset-4';

// Problems with the cart as a whole. Problems with one line are shown on it
export function CartNotices({ quote, error, onRetry }: CartNoticesProps) {
  const cart = useCart();
  const missing = quote?.missingProductIds ?? [];

  return (
    <>
      {error && (
        <Notice tone="bad">
          {error.message}{' '}
          <button type="button" onClick={onRetry} className={link}>
            Try again
          </button>{' '}
          or{' '}
          <button type="button" onClick={cart.clear} className={link}>
            empty the cart
          </button>
        </Notice>
      )}
      {missing.length > 0 && (
        <Notice tone="warn">
          Something in your cart is no longer sold.{' '}
          <button type="button" onClick={() => cart.removeMany(missing)} className={link}>
            Remove it
          </button>
        </Notice>
      )}
    </>
  );
}
