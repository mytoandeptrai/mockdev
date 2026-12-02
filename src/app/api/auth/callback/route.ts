import { type NextRequest, NextResponse } from 'next/server';

import { env } from '@/constants/env';
import { ROUTES } from '@/constants/routes';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/** Landing URL of the confirmation email: exchange the one-time code for a session, then open the app. */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code');

  if (code) {
    try {
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);

      if (!error) return NextResponse.redirect(`${env.APP_URL}${ROUTES.HOME}`);
    } catch {
      // Fall through to the login page.
    }
  }

  return NextResponse.redirect(`${env.APP_URL}${ROUTES.LOGIN}`);
}
