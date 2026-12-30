import type { LoginInput, Me, UpdateMeInput } from '@kontique/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../../lib/api';
import { setFont } from '../../lib/font';
import { setLanguage } from '../../lib/i18n';
import { setTheme } from '../../lib/theme';

export const ME_KEY = ['me'] as const;

/**
 * The account wins over this device, but only after the first run:
 * before that it holds defaults that would override the detected language.
 */
function applyPreferences(me: Me) {
  if (!me.onboardedAt) return me;
  void setLanguage(me.language);
  setTheme(me.theme);
  setFont(me.font);
  return me;
}

/** The signed-in user; `null` when signed out. */
export function useMe() {
  return useQuery<Me | null>({
    queryKey: ME_KEY,
    queryFn: async () => {
      try {
        return applyPreferences(await api<Me>('/me'));
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
  });
}

export function useLogin() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (json: LoginInput) => api<Me>('/auth/login', { method: 'POST', json }),
    onSuccess: (me) => client.setQueryData(ME_KEY, applyPreferences(me)),
  });
}

export function useLogout() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>('/auth/logout', { method: 'POST', json: {} }),
    onSuccess: () => {
      client.setQueryData(ME_KEY, null);
      // Nothing of this user may stay cached for the next one.
      client.removeQueries({ predicate: (query) => query.queryKey[0] !== ME_KEY[0] });
    },
  });
}

export function useUpdateMe() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (json: UpdateMeInput) => api<Me>('/me', { method: 'PATCH', json }),
    onSuccess: (me) => client.setQueryData(ME_KEY, me),
  });
}
