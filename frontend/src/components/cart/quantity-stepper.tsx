import { Minus, Plus } from 'lucide-react';
import { MAX_QUANTITY } from '@/lib/cart';
import { cn } from '@/lib/utils';

interface QuantityStepperProps {
  name: string;
  quantity: number;
  stock: number;
  onChange: (quantity: number) => void;
  className?: string;
}

const button =
  'grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-surface-raised disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent';

export function QuantityStepper({
  name,
  quantity,
  stock,
  onChange,
  className,
}: QuantityStepperProps) {
  return (
    <div
      role="group"
      aria-label={`Quantity of ${name}`}
      className={cn(
        'inline-flex items-center justify-between rounded-full border border-line-strong',
        className,
      )}
    >
      <button
        type="button"
        aria-label={quantity === 1 ? `Remove ${name}` : `One less ${name}`}
        onClick={() => onChange(quantity - 1)}
        className={button}
      >
        <Minus className="size-4" aria-hidden />
      </button>
      <span aria-live="polite" className="min-w-7 text-center text-sm font-semibold tabular-nums">
        {quantity}
      </span>
      <button
        type="button"
        aria-label={`One more ${name}`}
        // A courtesy for the buyer. The server checks the stock for real
        disabled={quantity >= Math.min(stock, MAX_QUANTITY)}
        onClick={() => onChange(quantity + 1)}
        className={button}
      >
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  );
}
