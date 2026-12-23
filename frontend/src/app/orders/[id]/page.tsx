import type { Metadata } from 'next';
import { OrderView } from '@/components/order/order-view';

export const metadata: Metadata = { title: 'Your order' };

export default async function OrderPage({ params }: PageProps<'/orders/[id]'>) {
  const { id } = await params;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-8 sm:pt-16">
      <OrderView id={id} />
    </div>
  );
}
