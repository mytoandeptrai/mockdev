import { NextRequest } from 'next/server';
import { vi } from 'vitest';

import proxy from '../proxy';

const { getProxyUser } = vi.hoisted(() => ({ getProxyUser: vi.fn() }));

vi.mock('@/lib/supabase/proxy', () => ({ getProxyUser }));

const call = async (path: string, role?: 'USER' | 'ADMIN') => {
  getProxyUser.mockResolvedValue(role ? { id: 'user-1', role } : null);

  return (await proxy(new NextRequest(`http://localhost:3000${path}`))).headers.get('location');
};

describe('proxy session guard', () => {
  it('sends anonymous visitors to the login page, keeping the locale', async () => {
    expect(await call('/dashboard')).toBe('http://localhost:3000/login');
    expect(await call('/question-bank')).toBe('http://localhost:3000/login');
    expect(await call('/vi/interview/setup')).toBe('http://localhost:3000/vi/login');
  });

  it('remembers a destination that carries a query, for after sign-in', async () => {
    expect(await call('/vi/interview/setup?questionId=abc')).toBe(
      'http://localhost:3000/vi/login?next=%2Finterview%2Fsetup%3FquestionId%3Dabc'
    );
  });

  it('lets anonymous visitors read the marketing and question pages', async () => {
    for (const path of [
      '/',
      '/vi',
      '/pricing',
      '/questions',
      '/vi/questions',
      '/questions/what-is-a-closure-3f2a9c1e',
    ]) {
      expect(await call(path)).toBeNull();
    }
  });

  it('does not treat a path that merely starts like a public one as public', async () => {
    expect(await call('/questions-export')).toBe('http://localhost:3000/login');
    expect(await call('/pricing/secret')).toBe('http://localhost:3000/login');
  });

  it('sends signed-in users from a marketing page to its in-app counterpart', async () => {
    expect(await call('/', 'USER')).toBe('http://localhost:3000/dashboard');
    expect(await call('/vi', 'USER')).toBe('http://localhost:3000/vi/dashboard');
    expect(await call('/pricing', 'USER')).toBe('http://localhost:3000/billing');
    expect(await call('/vi/questions', 'USER')).toBe('http://localhost:3000/vi/question-bank');
  });

  it('shows the policy pages to everyone', async () => {
    for (const path of ['/privacy', '/vi/terms', '/refund-policy', '/content-sources', '/about']) {
      expect(await call(path)).toBeNull();
      expect(await call(path, 'USER')).toBeNull();
    }
  });

  it('shows a public question page to signed-in users as it is', async () => {
    expect(await call('/questions/what-is-a-closure-3f2a9c1e', 'USER')).toBeNull();
  });

  it('keeps signed-in users away from the auth pages', async () => {
    expect(await call('/login', 'USER')).toBe('http://localhost:3000/dashboard');
    expect(await call('/vi/register', 'USER')).toBe('http://localhost:3000/vi/dashboard');
  });

  it('sends a user who just signed in to the destination the login page was given', async () => {
    expect(await call('/login?next=%2Finterview%2Fsetup%3FquestionId%3Dq1', 'USER')).toBe(
      'http://localhost:3000/interview/setup?questionId=q1'
    );
    expect(await call('/vi/login?next=%2F%2Fevil.example', 'USER')).toBe('http://localhost:3000/vi/dashboard');
    expect(await call('/login?next=%2F.%2F%2Fevil.example', 'USER')).toBe('http://localhost:3000/dashboard');
    expect(await call('/login?next=%2F.%2F%5Cevil.example', 'USER')).toBe('http://localhost:3000/dashboard');
  });

  it('lets anonymous visitors reach the auth pages', async () => {
    expect(await call('/login')).toBeNull();
    expect(await call('/register')).toBeNull();
  });

  it('lets signed-in users reach protected pages', async () => {
    expect(await call('/question-bank', 'USER')).toBeNull();
  });

  it('reserves the admin area for the ADMIN role', async () => {
    expect(await call('/admin/questions', 'USER')).toBe('http://localhost:3000/dashboard');
    expect(await call('/vi/admin/questions', 'USER')).toBe('http://localhost:3000/vi/dashboard');
    expect(await call('/admin/questions', 'ADMIN')).toBeNull();
  });

  it('keeps cookies of a session refreshed during validation', async () => {
    getProxyUser.mockImplementation(async (_req, cookiesToSet) => {
      cookiesToSet.push({ name: 'sb-token', value: 'fresh', options: { httpOnly: true } });

      return { id: 'user-1', role: 'USER' };
    });

    const response = await proxy(new NextRequest('http://localhost:3000/question-bank'));

    expect(response.cookies.get('sb-token')?.value).toBe('fresh');
  });
});
