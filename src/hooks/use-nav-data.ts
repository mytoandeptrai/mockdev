import { BookOpen, LayoutDashboard, type LucideIcon, Mic, ShieldCheck } from 'lucide-react';

import { ROUTES } from '@/constants/routes';
import { useTranslations } from '@/hooks/use-translations';

export interface INavItem {
  title: string;
  url: string;
  icon: LucideIcon;
}

export interface INavGroup {
  label?: string;
  items: INavItem[];
}

/** Sidebar entries. The admin group only exists for admins (the routes are guarded server-side as well). */
export function useNavData(isAdmin = false): INavGroup[] {
  const { t } = useTranslations('nav');

  const groups: INavGroup[] = [
    {
      items: [
        { title: t('dashboard'), url: ROUTES.HOME, icon: LayoutDashboard },
        { title: t('questions'), url: ROUTES.QUESTIONS, icon: BookOpen },
        { title: t('interview'), url: ROUTES.INTERVIEW_SETUP, icon: Mic },
      ],
    },
  ];

  if (isAdmin) {
    groups.push({
      label: t('admin'),
      items: [{ title: t('adminQuestions'), url: ROUTES.ADMIN_QUESTIONS, icon: ShieldCheck }],
    });
  }

  return groups;
}
