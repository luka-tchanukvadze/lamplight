import Link from 'next/link';
import { CartDrawer } from '@/components/cart/cart-drawer';
import { CheckoutNotice } from './checkout-notice';
import { LampSwitch } from './lamp-switch';

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-canvas/85 backdrop-blur-lg transition-colors duration-500">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:gap-4 sm:px-8">
        <Link href="/" className="mr-auto font-display text-xl font-bold tracking-tight">
          Lamplight
        </Link>
        <LampSwitch />
        <CartDrawer />
      </div>
      <CheckoutNotice />
    </header>
  );
}
