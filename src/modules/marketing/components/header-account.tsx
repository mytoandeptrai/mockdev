'use client';

import { useSessionQuery } from '@/api/auth';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { Link } from '@/i18n/navigation';

interface Labels {
  signIn: string;
  start: string;
  dashboard: string;
}

/** Sign-in buttons of the public header, or the way back to the app for a visitor who is already signed in. */
export function HeaderAccount({ labels }: { labels: Labels }) {
  const { data } = useSessionQuery();

  if (data?.signedIn) {
    return (
      <Button asChild>
        <Link href={ROUTES.HOME}>{labels.dashboard}</Link>
      </Button>
    );
  }

  return (
    <>
      <Button variant='ghost' asChild className='hidden sm:inline-flex'>
        <Link href={ROUTES.LOGIN}>{labels.signIn}</Link>
      </Button>
      <Button asChild>
        <Link href={ROUTES.REGISTER}>{labels.start}</Link>
      </Button>
    </>
  );
}

/** Sign-in link of the small-screen navigation; hidden once signed in. */
export function MobileSignIn({ label }: { label: string }) {
  const { data } = useSessionQuery();

  if (data?.signedIn) return null;

  return (
    <Link href={ROUTES.LOGIN} className='ml-auto sm:hidden'>
      {label}
    </Link>
  );
}
