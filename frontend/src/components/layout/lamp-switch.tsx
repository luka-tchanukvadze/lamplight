'use client';

import { useLayoutEffect, useSyncExternalStore } from 'react';
import { isLampOn, restoreLamp, setLamp, subscribeToLamp } from '@/lib/lamp';

export function LampSwitch() {
  const on = useSyncExternalStore(subscribeToLamp, isLampOn, () => false);

  useLayoutEffect(restoreLamp, []);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Desk lamp"
      title={on ? 'Turn the lamp off' : 'Turn the lamp on'}
      onClick={() => setLamp(!on)}
      className="lamp-switch relative h-full w-11 shrink-0"
    >
      {/* The cord starts above the header, so pulling it never shows its end */}
      <span aria-hidden className="lamp-cord absolute inset-x-0 -top-4 flex flex-col items-center">
        <span className="h-14 w-px bg-current opacity-60" />
        <span className="h-4 w-2.5 rounded-b-full rounded-t-sm bg-[#ffb84a] shadow-[0_0_14px_rgb(255_184_74/0.7)]" />
      </span>
    </button>
  );
}
