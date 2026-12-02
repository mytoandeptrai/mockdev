import { createSupabaseServerClient } from '@/lib/supabase/server';

/** Tells the prerendered public pages whether the visitor is signed in. Never a 401: anonymous is a normal answer. */
export async function GET() {
  let signedIn = false;

  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();

    signedIn = Boolean(data.user);
  } catch {
    // No session.
  }

  return Response.json({ signedIn }, { headers: { 'Cache-Control': 'no-store' } });
}
