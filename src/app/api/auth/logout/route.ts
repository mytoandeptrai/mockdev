import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function POST() {
  try {
    const supabase = await createSupabaseServerClient();

    // `local`: end this browser's session only, other devices stay signed in.
    await supabase.auth.signOut({ scope: 'local' });
  } catch {
    // Nothing to sign out of.
  }

  return new Response(null, { status: 204 });
}
