import { NEXT_PARAM, ROUTES } from '@/constants/routes';
import { redirect } from '@/i18n/navigation';
import type { PageProps } from '@/types/type';

/** There is no separate sign-up any more: old links to this page open the sign-in page. */
export default async function Page({ params, searchParams }: PageProps<{ locale: string }>) {
  const { locale } = await params;
  const next = (await searchParams)?.[NEXT_PARAM];

  return redirect({
    href: typeof next === 'string' ? { pathname: ROUTES.LOGIN, query: { [NEXT_PARAM]: next } } : ROUTES.LOGIN,
    locale,
  });
}
