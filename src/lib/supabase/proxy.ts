import { createServerClient } from '@supabase/ssr';
import type { NextRequest, NextResponse } from 'next/server';

import { env } from '@/constants/env';

type CookieToSet = { name: string; value: string; options?: Parameters<NextResponse['cookies']['set']>[2] };

export interface IProxyUser {
  id: string;
  /** Mirrored from `profiles.role` into the JWT by a database trigger. */
  role: string | null;
}

/**
 * Validate (and, when it expired, refresh) the Supabase session of a request inside the proxy.
 * Refreshed tokens are collected in `cookiesToSet`; the caller copies them onto whatever response it returns.
 */
export const getProxyUser = async (req: NextRequest, cookiesToSet: CookieToSet[]): Promise<IProxyUser | null> => {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return null;
  // No Supabase cookie means no session: skip the round trip to the Auth server.
  if (!req.cookies.getAll().some(({ name }) => name.startsWith('sb-'))) return null;

  const supabase = createServerClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    cookieOptions: { httpOnly: true },
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (cookies) => {
        for (const cookie of cookies) {
          req.cookies.set(cookie.name, cookie.value);
          cookiesToSet.push(cookie);
        }
      },
    },
  });

  try {
    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) return null;

    const role = data.user.app_metadata?.role;

    return { id: data.user.id, role: typeof role === 'string' ? role : null };
  } catch {
    return null;
  }
};
