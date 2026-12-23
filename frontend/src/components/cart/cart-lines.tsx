'use client';

import { Trash2 } from 'lucide-react';
import Image from 'next/image';
import { Skeleton } from '@/components/ui/skeleton';
import { useCart } from '@/hooks/use-cart';
import type { Quote, QuoteLine } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { QuantityStepper } from './quantity-stepper';

interface CartLinesProps {
  quote: Quote | undefined;
  // True while the numbers belong to the cart as it was one change ago
  isUpdating: boolean;
}

export function CartLines({ quote, isUpdating }: CartLinesProps) {
  const { items } = useCart();
  const lines = new Map(quote?.lines.map((line) => [line.product.id, line]));
  const missing = new Set(quote?.missingProductIds);

  // The cart decides which lines there are and the quote fills them in. A
  // removed line is gone at once, without waiting for the server
  return (
    <ul className="divide-y divide-line">
      {items
        .filter((item) => !missing.has(item.productId))
        .map((item) => {
          const line = lines.get(item.productId);

          return (
            <li key={item.productId} className="py-5">
              {line ? (
                <CartLine line={line} quantity={item.quantity} isUpdating={isUpdating} />
              ) : (
                <LineSkeleton />
              )}
            </li>
          );
        })}
    </ul>
  );
}

function CartLine({
  line: { product, lineTotalCents },
  quantity,
  isUpdating,
}: {
  line: QuoteLine;
  quantity: number;
  isUpdating: boolean;
}) {
  const cart = useCart();

  return (
    <div className="flex gap-4">
      <div className="relative size-16 shrink-0 min-[22rem]:size-20 overflow-hidden rounded-well bg-surface-raised">
        <Image src={product.imageUrl} alt="" fill sizes="80px" className="object-cover" />
      </div>

      <div className="min-w-0 flex-1">
        {/* The amount moves below a long name when they do not fit together */}
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <p className="font-semibold">{product.name}</p>
          <p
            className={cn(
              'font-semibold tabular-nums transition-opacity',
              isUpdating && 'opacity-40',
            )}
          >
            {formatMoney(lineTotalCents)}
          </p>
        </div>
        <p className="text-sm text-ink-subtle">{formatMoney(product.priceCents)} each</p>

        <div className="mt-2 flex items-center gap-1">
          <QuantityStepper
            name={product.name}
            quantity={quantity}
            stock={product.stock}
            onChange={(next) => cart.setQuantity(product.id, next)}
          />
          <button
            type="button"
            aria-label={`Remove ${product.name} from cart`}
            onClick={() => cart.remove(product.id)}
            className="grid size-11 place-items-center rounded-full text-ink-subtle transition-colors hover:bg-bad-soft hover:text-bad"
          >
            <Trash2 className="size-4" aria-hidden />
          </button>
        </div>

        {quantity > product.stock && (
          <p role="alert" className="mt-2 text-sm font-medium text-bad">
            {product.stock === 0 ? 'This just sold out.' : `Only ${product.stock} left.`}{' '}
            <button
              type="button"
              onClick={() => cart.setQuantity(product.id, product.stock)}
              className="underline underline-offset-4"
            >
              {product.stock === 0 ? 'Remove it' : `Change to ${product.stock}`}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

function LineSkeleton() {
  return (
    <div role="status" aria-label="Loading item" className="flex gap-4">
      <Skeleton className="size-20" />
      <div className="flex-1">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="mt-2 h-4 w-1/3" />
      </div>
    </div>
  );
}
