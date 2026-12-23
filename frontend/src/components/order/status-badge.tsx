import type { OrderStatus } from '@/lib/api';
import { cn } from '@/lib/utils';

const styles: Record<OrderStatus, { label: string; className: string }> = {
  PENDING: { label: 'Waiting for payment', className: 'bg-warn-soft text-warn' },
  PAID: { label: 'Paid', className: 'bg-ok-soft text-ok' },
  CANCELLED: { label: 'Cancelled', className: 'bg-bad-soft text-bad' },
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { label, className } = styles[status];

  return (
    <span
      role="status"
      className={cn(
        'inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold',
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
