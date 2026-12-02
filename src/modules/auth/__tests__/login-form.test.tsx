import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { vi } from 'vitest';

import { messages } from '@/messages';
import { LoginForm } from '../components/login-form';

vi.mock('@/assets/icons', () => ({ Icons: new Proxy({}, { get: () => () => null }) }));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
  getPathname: ({ href }: { href: string }) => href,
}));

const assign = vi.fn();

const renderForm = (search = '') => {
  window.history.replaceState(null, '', `/login${search}`);

  return render(
    <NextIntlClientProvider locale='en' messages={messages.en}>
      <LoginForm />
    </NextIntlClientProvider>
  );
};

describe('LoginForm', () => {
  const { location } = window;

  beforeAll(() => {
    Object.defineProperty(window, 'location', { configurable: true, value: { ...location, assign } });
  });
  afterAll(() => {
    Object.defineProperty(window, 'location', { configurable: true, value: location });
  });
  beforeEach(() => vi.clearAllMocks());

  it('offers Google as the only way to sign in', () => {
    renderForm();

    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeEnabled();
    expect(screen.queryByLabelText(/email/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Terms of Service' })).toHaveAttribute('href', '/terms');
  });

  it('starts Google sign-in for the page the visitor was heading to, but never off-site', async () => {
    for (const [search, next] of [
      ['', '/dashboard'],
      ['?next=%2Finterview%2Fsetup%3FquestionId%3Dabc', '/interview/setup?questionId=abc'],
      ['?next=%2F%2Fevil.example', '/dashboard'],
      ['?next=https%3A%2F%2Fevil.example', '/dashboard'],
      ['?next=%2F%5Cevil.example', '/dashboard'],
    ]) {
      assign.mockClear();

      const { unmount } = renderForm(search);

      window.location.search = search;
      await userEvent.click(screen.getByRole('button', { name: 'Continue with Google' }));
      expect(assign).toHaveBeenCalledWith(`/api/auth/google?${new URLSearchParams({ next })}`);
      unmount();
    }
  });

  it('explains why a Google sign-in did not go through', async () => {
    window.location.search = '?error=blocked';
    const blocked = renderForm('?error=blocked');

    expect(await screen.findByRole('alert')).toHaveTextContent(/blocked/i);
    blocked.unmount();

    window.location.search = '?error=google';
    renderForm('?error=google');

    expect(await screen.findByRole('alert')).toHaveTextContent(/did not complete/i);
    window.location.search = '';
  });
});
