import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface MessageProps {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}

// One shape for every "there is nothing here" moment: empty, failed, not found
export function Message({ icon: Icon, title, children, action }: MessageProps) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center px-4 py-16 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-surface-raised text-ink-muted">
        <Icon className="size-6" aria-hidden />
      </span>
      <h2 className="mt-5 text-xl font-semibold">{title}</h2>
      <p className="mt-2 text-sm text-ink-muted">{children}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
