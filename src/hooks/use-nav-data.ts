import {
  Bookmark,
  BookOpen,
  CreditCard,
  History,
  LayoutDashboard,
  type LucideIcon,
  Mic,
  Package,
  Receipt,
  Settings,
  UserCog,
  ShieldCheck,
  Users,
  ChartColumn,
} from 'lucide-react';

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
        { title: t('questions'), url: ROUTES.QUESTION_BANK, icon: BookOpen },
        { title: t('interview'), url: ROUTES.INTERVIEW_SETUP, icon: Mic },
        { title: t('history'), url: ROUTES.HISTORY, icon: History },
        { title: t('saved'), url: ROUTES.SAVED, icon: Bookmark },
        { title: t('pricing'), url: ROUTES.BILLING, icon: CreditCard },
      ],
    },
  ];

  if (isAdmin) {
    groups.push({
      label: t('admin'),
      items: [
        { title: t('adminUsers'), url: ROUTES.ADMIN_USERS, icon: UserCog },
        { title: t('adminQuestions'), url: ROUTES.ADMIN_QUESTIONS, icon: ShieldCheck },
        { title: t('adminInterviews'), url: ROUTES.ADMIN_INTERVIEWS, icon: Users },
        { title: t('adminPlans'), url: ROUTES.ADMIN_PLANS, icon: Package },
        { title: t('adminOrders'), url: ROUTES.ADMIN_ORDERS, icon: Receipt },
        { title: t('adminAiUsage'), url: ROUTES.ADMIN_AI_USAGE, icon: ChartColumn },
        { title: t('adminSettings'), url: ROUTES.ADMIN_SETTINGS, icon: Settings },
      ],
    });
  }

  return groups;
}
