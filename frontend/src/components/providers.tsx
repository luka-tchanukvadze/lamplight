'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { createQueryClient } from '@/lib/query';

export function Providers({ children }: { children: ReactNode }) {
  // In state, so it survives re-renders. Not in a module variable, because on
  // the server that would be shared between visitors
  const [queryClient] = useState(createQueryClient);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
