import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { connection } from 'next/server';
import { Catalog } from '@/components/catalog/catalog';
import { Hero } from '@/components/layout/hero';
import { api } from '@/lib/api';
import { createQueryClient, queryKeys } from '@/lib/query';

export default async function HomePage() {
  // Render on every request. A page built ahead of time would show old stock
  await connection();

  // Fetched here so the products are already in the HTML, then handed to React
  // Query in the browser. prefetchQuery never throws: if the API is down, the
  // browser tries again and shows the error itself
  const queryClient = createQueryClient();
  await queryClient.prefetchQuery({
    queryKey: queryKeys.products,
    queryFn: () => api.products(),
    retry: false,
  });

  return (
    <>
      <Hero />
      <section id="shop" className="mx-auto max-w-7xl scroll-mt-16 px-4 pt-10 sm:px-8 lg:pt-20">
        <h2 className="mb-6 text-3xl font-semibold tracking-tight sm:mb-8 sm:text-4xl">The shop</h2>
        <HydrationBoundary state={dehydrate(queryClient)}>
          <Catalog />
        </HydrationBoundary>
      </section>
    </>
  );
}
