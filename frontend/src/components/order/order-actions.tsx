'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { useChangeOrderStatus } from '@/hooks/queries';
import type { Order } from '@/lib/api';

export function OrderActions({ order }: { order: Order }) {
  const [isConfirming, setIsConfirming] = useState(false);
  const changeStatus = useChangeOrderStatus(order.id);

  // Final. The server refuses any change from here, so none is offered
  if (order.status === 'CANCELLED') return null;

  return (
    <div className="space-y-4">
      {changeStatus.error && <Notice tone="bad">{changeStatus.error.message}</Notice>}

      {isConfirming ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="w-full text-sm text-ink-muted">
            Cancel this order? The items go back on the shelf.
          </p>
          <Button
            variant="danger"
            loading={changeStatus.isPending}
            onClick={() =>
              changeStatus.mutate('CANCELLED', { onSettled: () => setIsConfirming(false) })
            }
          >
            Yes, cancel it
          </Button>
          <Button
            variant="secondary"
            // The request is already on its way and cannot be taken back
            disabled={changeStatus.isPending}
            onClick={() => setIsConfirming(false)}
          >
            Keep the order
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          {order.status === 'PENDING' && (
            <Button loading={changeStatus.isPending} onClick={() => changeStatus.mutate('PAID')}>
              Mark as paid
            </Button>
          )}
          <Button
            variant="danger"
            disabled={changeStatus.isPending}
            onClick={() => setIsConfirming(true)}
          >
            Cancel order
          </Button>
        </div>
      )}
    </div>
  );
}
