import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const tones = {
  warn: 'bg-warn-soft text-warn',
  bad: 'bg-bad-soft text-bad',
};

// role="alert" makes a screen reader say it when it appears
export function Notice({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) {
  return (
    <div role="alert" className={cn('rounded-well px-4 py-3 text-sm font-medium', tones[tone])}>
      {children}
    </div>
  );
}
