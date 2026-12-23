import type { Order, Quote } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';

type TotalsProps = Pick<Quote | Order, 'subtotalCents' | 'shippingCents' | 'totalCents'> & {
  freeShippingGapCents?: number;
  isUpdating?: boolean;
};

// Shows the numbers the server sent. Nothing is added up in the browser
export function Totals({
  subtotalCents,
  shippingCents,
  totalCents,
  freeShippingGapCents = 0,
  isUpdating = false,
}: TotalsProps) {
  return (
    <dl
      aria-busy={isUpdating}
      className={cn(
        'space-y-2 text-sm tabular-nums transition-opacity',
        isUpdating && 'opacity-40',
      )}
    >
      <div className="flex justify-between text-ink-muted">
        <dt>Subtotal</dt>
        <dd>{formatMoney(subtotalCents)}</dd>
      </div>
      <div className="flex justify-between text-right text-ink-muted">
        <dt>Shipping</dt>
        <dd>
          {shippingCents === 0 ? 'Free' : formatMoney(shippingCents)}
          {freeShippingGapCents > 0 && (
            <span className="block text-xs text-ink-subtle">
              Free if you add {formatMoney(freeShippingGapCents)}
            </span>
          )}
        </dd>
      </div>
      <div className="flex items-baseline justify-between border-t border-line pt-3 text-lg font-semibold">
        <dt>Total</dt>
        <dd>{formatMoney(totalCents)}</dd>
      </div>
    </dl>
  );
}
