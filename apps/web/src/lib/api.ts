export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly body?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  json?: unknown;
}

let sessionExpired: (() => void) | undefined;
let refreshing: Promise<unknown> | null = null;

/** Called when a request is still unauthorized after trying to refresh the session. */
export function onSessionExpired(handler: () => void) {
  sessionExpired = handler;
}

const isUnauthorized = (error: unknown) => error instanceof ApiError && error.status === 401;

async function refresh() {
  try {
    await send('/auth/refresh', { method: 'POST', json: {} });
  } catch (error) {
    // A 401 is judged by the retry: another tab may have refreshed already.
    if (!isUnauthorized(error)) throw error;
  }
}

/**
 * Only one refresh at a time, because a second use of a refresh token ends the session.
 * The Web Lock covers other tabs; it only exists on https and localhost.
 */
function refreshOnce() {
  refreshing ??= (
    navigator.locks ? navigator.locks.request('kq.refresh', refresh) : refresh()
  ).finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** Thin fetch wrapper for the same-origin /api. Refreshes an expired session transparently. */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  try {
    return await send<T>(path, options);
  } catch (error) {
    if (!isUnauthorized(error) || path.startsWith('/auth/')) throw error;
    await refreshOnce();
    try {
      return await send<T>(path, options);
    } catch (retryError) {
      if (isUnauthorized(retryError)) sessionExpired?.();
      throw retryError;
    }
  }
}

async function send<T>(path: string, { json, headers, ...init }: RequestOptions): Promise<T> {
  const response = await fetch(`/api${path}`, {
    credentials: 'same-origin',
    ...init,
    headers: { ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: json !== undefined ? JSON.stringify(json) : undefined,
  });

  const text = await response.text();
  const body: unknown = text ? safeJson(text) : undefined;

  if (!response.ok) {
    const message =
      typeof body === 'object' && body !== null && 'error' in body
        ? String((body as { error: unknown }).error)
        : response.statusText;
    throw new ApiError(response.status, message, body);
  }
  return body as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
