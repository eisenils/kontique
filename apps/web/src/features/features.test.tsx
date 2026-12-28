import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DesignSystemPage } from '../design-system/DesignSystemPage';
import { PATTERNS, PatternPage, type PatternName } from '../design-system/patterns';
import { SettingsPage } from '../pages/SettingsPage';
import '../lib/i18n';
import { setLanguage } from '../lib/i18n';
import { LoginView } from './auth/LoginView';
import { TransactionRow } from './transactions/TransactionRow';

beforeEach(async () => {
  await setLanguage('en');
  localStorage.clear();
  delete document.documentElement.dataset.font;
});

describe('LoginView', () => {
  it('submits the trimmed email and the password', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<LoginView onSubmit={onSubmit} />);
    await user.type(screen.getByLabelText('Email'), '  me@example.com ');
    await user.type(screen.getByLabelText('Password'), 'secret');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(onSubmit).toHaveBeenCalledWith({ email: 'me@example.com', password: 'secret' });
  });

  it('shows an error and can reveal the password', async () => {
    const user = userEvent.setup();
    render(<LoginView error="Nope" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Nope');
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'text');
  });
});

describe('TransactionRow', () => {
  const base = {
    id: '1',
    counterparty: 'Acme',
    categoryLabel: 'Salary',
    accountName: 'Checking',
    time: '09:00',
  };

  it('shows income with an explicit plus sign', () => {
    render(
      <TransactionRow language="en" data={{ ...base, type: 'INCOME', amountCents: 285000 }} />,
    );
    expect(screen.getByText(/\+.*2,850\.00/)).toBeInTheDocument();
  });

  it('formats German amounts', () => {
    render(
      <TransactionRow language="de" data={{ ...base, type: 'EXPENSE', amountCents: -2349 }} />,
    );
    expect(screen.getByText(/23,49/)).toBeInTheDocument();
  });
});

describe('typeface option', () => {
  it('switches to the system font in settings', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <SettingsPage />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('radio', { name: 'System' }));
    expect(document.documentElement.dataset.font).toBe('system');
    expect(localStorage.getItem('kq.font')).toBe('system');
  });
});

describe('design system', () => {
  it('renders the style guide', () => {
    render(<DesignSystemPage />);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Kontique design system' }),
    ).toBeInTheDocument();
  });

  it.each(Object.keys(PATTERNS) as PatternName[])('renders the %s screen', (name) => {
    const client = new QueryClient();
    const { container } = render(
      <QueryClientProvider client={client}>
        <PatternPage name={name} />
      </QueryClientProvider>,
    );
    expect(container.firstChild).not.toBeNull();
  });
});
