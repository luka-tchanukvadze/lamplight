'use client';

import { PackageOpen, PlugZap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Message } from '@/components/ui/message';
import { Skeleton } from '@/components/ui/skeleton';
import { useProducts } from '@/hooks/queries';
import { ProductCard } from './product-card';

const GRID = 'grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4';

export function Catalog() {
  const { data: products, error, isFetching, refetch } = useProducts();

  if (products?.length) {
    return (
      <div className={GRID}>
        {products.map((product, index) => (
          <ProductCard key={product.id} product={product} eager={index < 4} />
        ))}
      </div>
    );
  }

  if (products) {
    return (
      <Message icon={PackageOpen} title="The shelves are empty">
        Run <code>npm run seed</code> in the backend folder to add the sample products.
      </Message>
    );
  }

  if (error) {
    return (
      <Message
        icon={PlugZap}
        title="We could not load the shop"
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
    <div role="status" aria-label="Loading products" className={GRID}>
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index}>
          <Skeleton className="aspect-square rounded-tile" />
          <Skeleton className="mt-4 h-5 w-3/4" />
          <Skeleton className="mt-2 h-4 w-full" />
        </div>
      ))}
    </div>
  );
}
