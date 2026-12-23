'use client';

import { ShoppingBag, X } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { Button, buttonStyles } from '@/components/ui/button';
import { Message } from '@/components/ui/message';
import { useQuote } from '@/hooks/queries';
import { useCart } from '@/hooks/use-cart';
import { CartLines } from './cart-lines';
import { CartNotices } from './cart-notices';
import { Totals } from './totals';

// The button in the header together with the panel it opens
//
// A native <dialog> already does the hard parts: it keeps the keyboard focus
// inside, closes on Escape, and gives the focus back to the button afterwards
export function CartDrawer() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const { items, count } = useCart();
  const { data: quote, error, isPlaceholderData, refetch } = useQuote(items, isOpen);

  const isEmpty = items.length === 0;
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => {
          dialog.current?.showModal();
          setIsOpen(true);
        }}
        className="flex h-11 items-center gap-2 rounded-full border border-line-strong px-4 text-sm font-semibold transition-colors hover:bg-surface-raised"
      >
        <ShoppingBag className="size-4" aria-hidden />
        <span className="sr-only">Open</span> Cart
        {count > 0 && (
          <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 text-xs text-on-accent tabular-nums">
            {count}
          </span>
        )}
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="cart-title"
        onClose={() => setIsOpen(false)}
        // The dialog itself is only hit outside the panel, on the backdrop
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        className="drawer fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-md bg-surface text-ink shadow-pop"
      >
        {/* On a phone held sideways the list alone would be too low to use, so
            there the whole panel scrolls */}
        <div className="flex h-full flex-col short:overflow-y-auto short:overscroll-contain">
          <div className="flex items-center justify-between border-b border-line py-4 pr-3 pl-5 sm:pl-6 short:py-1">
            <h2 id="cart-title" className="text-xl font-semibold">
              Your cart
            </h2>
            <button
              type="button"
              aria-label="Close cart"
              onClick={close}
              className="grid size-11 place-items-center rounded-full hover:bg-surface-raised"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>

          {isEmpty ? (
            <Message
              icon={ShoppingBag}
              title="Nothing in here yet"
              action={
                <Button variant="secondary" onClick={close}>
                  Keep looking
                </Button>
              }
            >
              Add something from the shop and it will wait for you here.
            </Message>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6 short:flex-none short:overflow-visible">
                {(quote || !error) && <CartLines quote={quote} isUpdating={isPlaceholderData} />}
              </div>
              <div className="space-y-4 border-t border-line p-5 sm:px-6">
                <CartNotices quote={quote} error={error} onRetry={() => void refetch()} />
                {quote && <Totals {...quote} isUpdating={isPlaceholderData} />}
                <Link
                  href="/checkout"
                  onClick={close}
                  className={buttonStyles('primary', 'w-full')}
                >
                  Go to checkout
                </Link>
              </div>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
