import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { mobileApi } from '../api';
import type { ActivityItem, Business, ChatThread } from '../types';

export const QUERY_KEYS = {
  bootstrap: ['bootstrap'] as const,
  me: ['me'] as const,
};

export function useBootstrapQuery() {
  return useQuery({
    queryKey: QUERY_KEYS.bootstrap,
    queryFn: async () => {
      const res = await mobileApi.bootstrap();
      if (!res.ok) throw new Error(res.error || 'Error cargando datos.');
      return res.data;
    },
    staleTime: 30_000,
    retry: 2,
  });
}

export function useMeQuery(enabled: boolean) {
  return useQuery({
    queryKey: QUERY_KEYS.me,
    enabled,
    queryFn: async () => {
      const res = await mobileApi.me();
      if (!res.ok) throw new Error(res.error || 'Sesión expirada.');
      return res.data;
    },
    retry: false,
  });
}

export function useSyncWorkspaceMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      chats?: ChatThread[];
      activity?: ActivityItem[];
      favorites?: string[];
      businesses?: Business[];
    }) => {
      const res = await mobileApi.syncWorkspace(payload);
      if (!res.ok) throw new Error(res.error || 'No se pudo sincronizar.');
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.bootstrap });
    },
  });
}
