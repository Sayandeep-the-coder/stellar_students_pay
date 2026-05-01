'use client';

import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useWebSocket } from '@/lib/hooks/useWebSocket';

const queryClient = new QueryClient();

function WebSocketInitializer() {
  useWebSocket();
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <WebSocketInitializer />
      {children}
    </QueryClientProvider>
  );
}
