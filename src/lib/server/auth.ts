import 'server-only';

import type { Profile } from '@/generated/prisma/client';
import { Role } from '@/generated/prisma/enums';
import { HttpStatus } from '@/enums/enum';
import { prisma } from '@/lib/server/prisma';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/** `code` of the 403 a blocked account gets from every API. */
export const ACCOUNT_BLOCKED = 'account_blocked';

/**
 * Profile of the signed-in user, or `null`. The auth user is verified against Supabase and mirrored into
 * `profiles` here as a safety net for accounts created before the database trigger existed.
 */
export const getCurrentProfile = async (): Promise<Profile | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user?.email) return null;

  const { id, email, user_metadata: metadata } = data.user;
  const existing = await prisma.profile.findUnique({ where: { id } });

  if (existing) return existing;

  return prisma.profile.upsert({
    where: { id },
    update: {},
    create: { id, email, fullName: typeof metadata?.full_name === 'string' ? metadata.full_name : null },
  });
};

/** Rejects with a 401 that `createApiErrorResponse` forwards to the browser. */
export const requireProfile = async (): Promise<Profile> => {
  const profile = await getCurrentProfile();

  if (!profile) throw { status: HttpStatus.UNAUTHORIZED, message: 'Not authenticated' };
  if (profile.blockedAt) throw { status: HttpStatus.FORBIDDEN, message: 'Account blocked', errorCode: ACCOUNT_BLOCKED };

  return profile;
};

/** Authoritative admin check (database role), used by every admin Route Handler. */
export const requireAdmin = async (): Promise<Profile> => {
  const profile = await requireProfile();

  if (profile.role !== Role.ADMIN) throw { status: HttpStatus.FORBIDDEN, message: 'Admin role required' };

  return profile;
};
