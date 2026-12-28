import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '../lib/i18n';
import { setLanguage } from '../lib/i18n';
import { App } from './App';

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

beforeEach(async () => {
  await setLanguage('en');
  // The dashboard asks the API for its health; answer like a healthy server.
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(JSON.stringify({ status: 'ok', db: 'up', time: new Date().toISOString() }), {
          status: 200,
        }),
    ),
  );
});

describe('app shell', () => {
  it('shows the navigation and the dashboard', async () => {
    renderAt('/');
    expect(screen.getAllByRole('link', { name: 'Transactions' }).length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { level: 1, name: 'Home' })).toBeInTheDocument();
    expect((await screen.findAllByText('Running')).length).toBe(2);
  });

  it('switches the language in settings', async () => {
    const user = userEvent.setup();
    renderAt('/settings');
    await user.click(screen.getByRole('radio', { name: 'Deutsch' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Einstellungen' }),
    ).toBeInTheDocument();
  });
});
