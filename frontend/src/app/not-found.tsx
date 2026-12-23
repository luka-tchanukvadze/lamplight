import { Lightbulb } from 'lucide-react';
import Link from 'next/link';
import { buttonStyles } from '@/components/ui/button';
import { Message } from '@/components/ui/message';

export default function NotFound() {
  return (
    <Message
      icon={Lightbulb}
      title="It is dark in here"
      action={
        <Link href="/" className={buttonStyles()}>
          Back to the shop
        </Link>
      }
    >
      There is no page at this address.
    </Message>
  );
}
