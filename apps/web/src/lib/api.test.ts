import { describe, expect, it, vi } from 'vitest';
import { api, onSessionExpired } from './api';

describe('api', () => {
  it('refreshes once for parallel requests', async () => {
    let valid = false;
    const fetch = vi.fn(async (url: string) => {
      if (url === '/api/auth/refresh') {
        valid = true;
        return new Response(null, { status: 204 });
      }
      return new Response('{}', { status: valid ? 200 : 401 });
    });
    vi.stubGlobal('fetch', fetch);
    await Promise.all([api('/a'), api('/b'), api('/c')]);
    expect(fetch.mock.calls.filter(([url]) => url === '/api/auth/refresh')).toHaveLength(1);
  });

  it('reports an expired session when refreshing does not help', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401 })));
    const expired = vi.fn();
    onSessionExpired(expired);
    await expect(api('/me')).rejects.toMatchObject({ status: 401 });
    expect(expired).toHaveBeenCalledOnce();
  });
});
