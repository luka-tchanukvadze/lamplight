import type { Metadata } from 'next';
import { CheckoutView } from '@/components/cart/checkout-view';

export const metadata: Metadata = { title: 'Checkout' };

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-8 sm:pt-14">
      <h1 className="mb-6 text-4xl font-semibold tracking-tight sm:text-5xl">Checkout</h1>
      <CheckoutView />
    </div>
  );
}
