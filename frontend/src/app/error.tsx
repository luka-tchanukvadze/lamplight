'use client';

import { LightbulbOff } from 'lucide-react';
import Link from 'next/link';
import { Button, buttonStyles } from '@/components/ui/button';
import { Message } from '@/components/ui/message';

// Shown when a page breaks while it renders. The header stays, because it is in
// the layout around this
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <Message
      icon={LightbulbOff}
      title="The bulb went out"
      action={
        <div className="flex flex-wrap justify-center gap-3">
          <Button onClick={retry}>Try again</Button>
          <Link href="/" className={buttonStyles('secondary')}>
            Back to the shop
          </Link>
        </div>
      }
    >
      Something on this page broke. Your cart is still there.
    </Message>
  );
}
