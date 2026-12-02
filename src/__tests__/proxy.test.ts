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
    expect(await call('/questions')).toBe('http://localhost:3000/login');
    expect(await call('/vi/interview/setup')).toBe('http://localhost:3000/vi/login');
  });

  it('keeps signed-in users away from the auth pages', async () => {
    expect(await call('/login', 'USER')).toBe('http://localhost:3000/');
    expect(await call('/vi/register', 'USER')).toBe('http://localhost:3000/vi');
  });

  it('lets anonymous visitors reach the auth pages', async () => {
    expect(await call('/login')).toBeNull();
    expect(await call('/register')).toBeNull();
  });

  it('lets signed-in users reach protected pages', async () => {
    expect(await call('/questions', 'USER')).toBeNull();
  });

  it('reserves the admin area for the ADMIN role', async () => {
    expect(await call('/admin/questions', 'USER')).toBe('http://localhost:3000/');
    expect(await call('/vi/admin/questions', 'USER')).toBe('http://localhost:3000/vi');
    expect(await call('/admin/questions', 'ADMIN')).toBeNull();
  });

  it('keeps cookies of a session refreshed during validation', async () => {
    getProxyUser.mockImplementation(async (_req, cookiesToSet) => {
      cookiesToSet.push({ name: 'sb-token', value: 'fresh', options: { httpOnly: true } });

      return { id: 'user-1', role: 'USER' };
    });

    const response = await proxy(new NextRequest('http://localhost:3000/questions'));

    expect(response.cookies.get('sb-token')?.value).toBe('fresh');
  });
});
