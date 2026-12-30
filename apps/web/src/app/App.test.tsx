import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '../lib/i18n';
import { setLanguage } from '../lib/i18n';
import { App } from './App';

const user = {
  id: 'u1',
  email: 'me@example.com',
  name: 'Me',
  role: 'OWNER',
  language: 'en',
  theme: 'system',
  font: 'brand',
  timezone: 'Europe/Berlin',
  onboardedAt: '2026-12-29T10:00:00.000Z' as string | null,
};

/** A tiny stand-in for the API with the same status codes. */
let server: { session: 'valid' | 'expired' | 'none'; me: typeof user; calls: string[] };

beforeEach(async () => {
  localStorage.clear();
  await setLanguage('en');
  server = { session: 'valid', me: { ...user }, calls: [] };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const call = `${init.method ?? 'GET'} ${url}`;
      server.calls.push(call);
      const reply = (status: number, body?: unknown) =>
        new Response(body === undefined ? null : JSON.stringify(body), { status });
      const body = init.body ? JSON.parse(String(init.body)) : {};

      if (url === '/api/health') return reply(200, { status: 'ok', db: 'up', time: '' });
      if (call === 'POST /api/auth/login') {
        if (body.password !== 'right') return reply(401, { error: 'invalid_credentials' });
        server.session = 'valid';
        return reply(200, server.me);
      }
      if (call === 'POST /api/auth/refresh') {
        if (server.session === 'none') return reply(401, { error: 'unauthorized' });
        server.session = 'valid';
        return reply(204);
      }
      if (call === 'POST /api/auth/logout') {
        server.session = 'none';
        return reply(204);
      }
      if (server.session !== 'valid') return reply(401, { error: 'unauthorized' });
      if (call === 'PATCH /api/me') {
        const { onboarded, ...patch } = body;
        Object.assign(server.me, patch, onboarded ? { onboardedAt: user.onboardedAt } : {});
      }
      return reply(200, server.me);
    }),
  );
});

function renderAt(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const heading = (name: string) => screen.findByRole('heading', { level: 1, name });

async function signIn(password: string) {
  const actor = userEvent.setup();
  await actor.type(await screen.findByLabelText('Email'), 'me@example.com');
  await actor.type(screen.getByLabelText('Password'), password);
  await actor.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('auth', () => {
  it('shows the login instead of app pages when signed out', async () => {
    server.session = 'none';
    renderAt('/settings');
    expect(await heading('Welcome back')).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('shows an error for wrong credentials', async () => {
    server.session = 'none';
    renderAt('/login');
    await signIn('wrong');
    expect(await screen.findByRole('alert')).toHaveTextContent("don't match");
  });

  it('returns to the requested page after sign-in', async () => {
    server.session = 'none';
    renderAt('/transactions');
    await signIn('right');
    expect(await heading('Transactions')).toBeInTheDocument();
  });

  it('refreshes an expired session without showing the login', async () => {
    server.session = 'expired';
    renderAt('/');
    expect(await heading('Home')).toBeInTheDocument();
    expect(server.calls).toContain('POST /api/auth/refresh');
  });

  it('signs out from settings', async () => {
    renderAt('/settings');
    await heading('Settings');
    const buttons = screen.getAllByRole('button', { name: 'Sign out' });
    await userEvent.click(buttons.at(-1)!);
    expect(await heading('Welcome back')).toBeInTheDocument();
  });
});

describe('first run', () => {
  it.each(['Finish', 'Skip'])('redirects a new user; %s saves and opens Home', async (name) => {
    server.me.onboardedAt = null;
    renderAt('/settings');
    expect(await heading('Make it yours')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name }));
    expect(await heading('Home')).toBeInTheDocument();
    expect(server.me.onboardedAt).not.toBeNull();
  });

  it('keeps the device language for a new user', async () => {
    server.me.onboardedAt = null;
    await setLanguage('de');
    renderAt('/');
    expect(await heading('Mach es zu deinem')).toBeInTheDocument();
  });

  it('is not shown again', async () => {
    renderAt('/welcome');
    expect(await heading('Home')).toBeInTheDocument();
  });
});

describe('preferences', () => {
  it('applies the account language and saves changes', async () => {
    server.me.language = 'de';
    renderAt('/settings');
    expect(await heading('Einstellungen')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'English' }));
    await waitFor(() => expect(server.me.language).toBe('en'));
  });
});
