'use client';

import Image from 'next/image';
import { QuantityStepper } from '@/components/cart/quantity-stepper';
import { Button } from '@/components/ui/button';
import { useCart } from '@/hooks/use-cart';
import type { Product } from '@/lib/api';
import { quantityOf } from '@/lib/cart';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';

const LOW_STOCK = 5;

function StockLabel({ stock }: { stock: number }) {
  if (stock === 0) return <span className="text-ink-subtle">Sold out</span>;
  if (stock === 1) return <span className="font-semibold text-warn">Last one</span>;
  if (stock <= LOW_STOCK) return <span className="font-semibold text-warn">{stock} left</span>;

  return <span className="text-ink-subtle">{stock} in stock</span>;
}

export function ProductCard({ product, eager }: { product: Product; eager: boolean }) {
  const cart = useCart();
  const quantity = quantityOf(cart.items, product.id);
  const soldOut = product.stock === 0;

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-square overflow-hidden rounded-tile bg-surface-raised">
        <Image
          src={product.imageUrl}
          alt=""
          fill
          loading={eager ? 'eager' : 'lazy'}
          sizes="(min-width: 1024px) 280px, (min-width: 768px) 33vw, 50vw"
          className={cn(
            'object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]',
            soldOut && 'opacity-45 grayscale',
          )}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="text-base font-semibold sm:text-lg">{product.name}</h3>
        <p className="font-semibold tabular-nums">{formatMoney(product.priceCents)}</p>
      </div>
      <p className="mt-1 text-sm text-ink-muted">{product.description}</p>
      <p className="mt-2 text-xs">
        <StockLabel stock={product.stock} />
      </p>

      {/* Pushed to the bottom, so the buttons of one row line up */}
      <div className="mt-auto pt-4">
        {quantity > 0 ? (
          <QuantityStepper
            name={product.name}
            quantity={quantity}
            stock={product.stock}
            onChange={(next) => cart.setQuantity(product.id, next)}
            className="w-full"
          />
        ) : (
          <Button
            variant="secondary"
            disabled={soldOut}
            onClick={() => cart.add(product.id)}
            className="h-11.5 w-full px-3"
          >
            {soldOut ? (
              'Sold out'
            ) : (
              <span>
                Add <span className="sr-only">{product.name}</span> to cart
              </span>
            )}
          </Button>
        )}
      </div>
    </article>
  );
}
