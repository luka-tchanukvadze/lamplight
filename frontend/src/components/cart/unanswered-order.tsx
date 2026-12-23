import { Hourglass } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Message } from '@/components/ui/message';
import { Notice } from '@/components/ui/notice';

interface UnansweredOrderProps {
  count: number;
  error: Error | null;
  isSending: boolean;
  onRetry: () => void;
}

// Takes the place of the cart. The stock and the cart may already have changed
// because of this order, so nothing else on the page could be trusted
export function UnansweredOrder({ count, error, isSending, onRetry }: UnansweredOrderProps) {
  return (
    <>
      {error && <Notice tone="bad">{error.message}</Notice>}
      <Message
        icon={Hourglass}
        title="Your order has no answer yet"
        action={
          <Button loading={isSending} onClick={onRetry}>
            Try again
          </Button>
        }
      >
        We sent your order for {count} {count === 1 ? 'item' : 'items'} and did not hear back, so it
        may have gone through. Trying again is safe. It is the same order, and never a second one.
      </Message>
    </>
  );
}
