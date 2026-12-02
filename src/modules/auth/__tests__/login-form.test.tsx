import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { vi } from 'vitest';

import { messages } from '@/messages';
import { LoginForm } from '../components/login-form';

const { loginRequest, replace } = vi.hoisted(() => ({ loginRequest: vi.fn(), replace: vi.fn() }));

vi.mock('@/assets/icons', () => ({ Icons: new Proxy({}, { get: () => () => null }) }));
vi.mock('@/api/auth/requests', () => ({ loginRequest, logoutRequest: vi.fn(), registerRequest: vi.fn() }));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
  useRouter: () => ({ replace, refresh: vi.fn() }),
}));

const renderForm = () =>
  render(
    <NextIntlClientProvider locale='en' messages={messages.en}>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
        <LoginForm />
      </QueryClientProvider>
    </NextIntlClientProvider>
  );

describe('LoginForm', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows translated validation errors and does not submit', async () => {
    renderForm();

    await userEvent.type(screen.getByPlaceholderText('your@email.com'), 'a@b');
    await userEvent.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(await screen.findByText('Invalid email')).toBeInTheDocument();
    expect(loginRequest).not.toHaveBeenCalled();
  });

  it('logs in and goes to the dashboard', async () => {
    loginRequest.mockResolvedValue({ authenticated: true });
    renderForm();

    await userEvent.type(screen.getByPlaceholderText('your@email.com'), 'a@b.co');
    await userEvent.type(screen.getByPlaceholderText('Enter your password'), 'secret');
    await userEvent.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/dashboard'));
    expect(loginRequest.mock.calls[0][0]).toEqual({ email: 'a@b.co', password: 'secret' });
  });

  it('returns to the page the visitor was sent to sign in for, but never off-site', async () => {
    loginRequest.mockResolvedValue({ authenticated: true });

    for (const [search, target] of [
      ['?next=%2Finterview%2Fsetup%3FquestionId%3Dabc', '/interview/setup?questionId=abc'],
      ['?next=%2F%2Fevil.example', '/dashboard'],
      ['?next=https%3A%2F%2Fevil.example', '/dashboard'],
      ['?next=%2F%09%2Fevil.example', '/dashboard'],
      ['?next=%2F%5Cevil.example', '/dashboard'],
      ['?next=%2F%0A%2Fevil.example%2Fx', '/dashboard'],
    ]) {
      window.history.replaceState(null, '', `/login${search}`);
      replace.mockClear();

      const { unmount } = renderForm();

      await userEvent.type(screen.getByPlaceholderText('your@email.com'), 'a@b.co');
      await userEvent.type(screen.getByPlaceholderText('Enter your password'), 'secret');
      await userEvent.click(screen.getByRole('button', { name: 'Sign In' }));
      await waitFor(() => expect(replace).toHaveBeenCalledWith(target));
      unmount();
    }

    window.history.replaceState(null, '', '/login');
  });

  it('shows a generic error when the credentials are rejected', async () => {
    loginRequest.mockRejectedValue({ status: 401, message: 'bad credentials' });
    renderForm();

    await userEvent.type(screen.getByPlaceholderText('your@email.com'), 'a@b.co');
    await userEvent.type(screen.getByPlaceholderText('Enter your password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('tells the user to confirm their email first', async () => {
    loginRequest.mockRejectedValue({ status: 403, message: 'x', details: { code: 'email_not_confirmed' } });
    renderForm();

    await userEvent.type(screen.getByPlaceholderText('your@email.com'), 'a@b.co');
    await userEvent.type(screen.getByPlaceholderText('Enter your password'), 'secret');
    await userEvent.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(await screen.findByText(/confirm your email/i)).toBeInTheDocument();
  });

  it('shows Google sign-in as coming soon', () => {
    renderForm();

    expect(screen.getByRole('button', { name: 'Google - Coming Soon' })).toBeDisabled();
  });
});
