import { useQuery } from '@tanstack/react-query';
import { ApiError, api } from '../lib/api';

export interface Health {
  status: 'ok' | 'degraded';
  db: 'up' | 'down';
  time: string;
}

export function useHealth() {
  return useQuery<Health | null>({
    queryKey: ['health'],
    queryFn: async () => {
      try {
        return await api<Health>('/health');
      } catch (error) {
        // 503 still carries a body that says which part is down.
        if (error instanceof ApiError && error.body && typeof error.body === 'object') {
          return error.body as Health;
        }
        return null; // server unreachable
      }
    },
    refetchInterval: 30_000,
  });
}
