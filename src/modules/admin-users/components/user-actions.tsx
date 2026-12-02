'use client';

import { Ban, CreditCard, MoreHorizontal, RotateCcw, ShieldCheck, ShieldOff, Trash2, Unlock } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import {
  type IAdminUser,
  useAssignUserPlanMutation,
  useDeleteAdminUserMutation,
  useResetUserPlanMutation,
  useUpdateAdminUserMutation,
} from '@/api/admin-users';
import { BILLING_CYCLES, type TBillingCycle, useAdminPlansQuery } from '@/api/billing';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTranslations } from '@/hooks';

type Action = 'role' | 'block' | 'plan' | 'reset' | 'delete';

interface Props {
  user: IAdminUser;
  /** Admins cannot change their own role, block or delete themselves. */
  isSelf: boolean;
  onDeleted?: () => void;
}

/** Menu of everything an admin can do to one account; each action asks for confirmation first. */
export function UserActions({ user, isSelf, onDeleted }: Props) {
  const { t } = useTranslations('admin.users');
  const { t: tBilling } = useTranslations('billing');
  const { t: tCommon } = useTranslations('common');
  const [action, setAction] = useState<Action | null>(null);
  const [planId, setPlanId] = useState('');
  const [cycle, setCycle] = useState<TBillingCycle>('MONTHLY');
  const { data: plans } = useAdminPlansQuery();
  const update = useUpdateAdminUserMutation();
  const assign = useAssignUserPlanMutation();
  const reset = useResetUserPlanMutation();
  const remove = useDeleteAdminUserMutation();
  const isPending = update.isPending || assign.isPending || reset.isPending || remove.isPending;
  const paidPlans = (plans ?? []).filter((plan) => !plan.isDefault);
  const name = user.fullName ?? user.email;
  const isBlocked = Boolean(user.blockedAt);
  const nextRole = user.role === 'ADMIN' ? 'USER' : 'ADMIN';

  const callbacks = (message: string, after?: () => void) => ({
    onSuccess: () => {
      toast.success(message);
      setAction(null);
      after?.();
    },
    onError: () => toast.error(t('failed')),
  });

  const confirm = () => {
    if (action === 'role') update.mutate({ id: user.id, role: nextRole }, callbacks(t('roleChanged')));
    if (action === 'block') {
      update.mutate({ id: user.id, blocked: !isBlocked }, callbacks(t(isBlocked ? 'unblocked' : 'blocked')));
    }
    if (action === 'plan' && planId) assign.mutate({ id: user.id, planId, cycle }, callbacks(t('planChanged')));
    if (action === 'reset') reset.mutate(user.id, callbacks(t('planReset')));
    if (action === 'delete') remove.mutate(user.id, callbacks(t('deleted'), onDeleted));
  };

  const copy: Record<Action, { title: string; description: string; confirm: string }> = {
    role: {
      title: t(nextRole === 'ADMIN' ? 'makeAdmin' : 'makeUser'),
      description: t(nextRole === 'ADMIN' ? 'makeAdminDescription' : 'makeUserDescription', { name }),
      confirm: tCommon('confirm'),
    },
    block: {
      title: t(isBlocked ? 'unblock' : 'block'),
      description: t(isBlocked ? 'unblockDescription' : 'blockDescription', { name }),
      confirm: t(isBlocked ? 'unblock' : 'block'),
    },
    plan: { title: t('changePlan'), description: t('changePlanDescription', { name }), confirm: t('changePlan') },
    reset: { title: t('resetPlan'), description: t('resetPlanDescription', { name }), confirm: t('resetPlan') },
    delete: { title: t('delete'), description: t('deleteDescription', { name }), confirm: t('delete') },
  };
  const current = action ? copy[action] : null;
  const isDestructive = action === 'delete' || (action === 'block' && !isBlocked);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size='icon' variant='ghost' aria-label={t('actionsFor', { name })}>
            <MoreHorizontal aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuItem
            onSelect={() => {
              setPlanId(user.plan.isPaid ? user.plan.id : (paidPlans[0]?.id ?? ''));
              setAction('plan');
            }}
          >
            <CreditCard aria-hidden />
            {t('changePlan')}
          </DropdownMenuItem>
          {user.plan.isPaid ? (
            <DropdownMenuItem onSelect={() => setAction('reset')}>
              <RotateCcw aria-hidden />
              {t('resetPlan')}
            </DropdownMenuItem>
          ) : null}
          {isSelf ? null : (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setAction('role')}>
                {nextRole === 'ADMIN' ? <ShieldCheck aria-hidden /> : <ShieldOff aria-hidden />}
                {t(nextRole === 'ADMIN' ? 'makeAdmin' : 'makeUser')}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setAction('block')}>
                {isBlocked ? <Unlock aria-hidden /> : <Ban aria-hidden />}
                {t(isBlocked ? 'unblock' : 'block')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className='text-destructive focus:text-destructive'
                onSelect={() => setAction('delete')}
              >
                <Trash2 aria-hidden />
                {t('delete')}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={action !== null} onOpenChange={(next) => !next && !isPending && setAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{current?.title}</DialogTitle>
            <DialogDescription>{current?.description}</DialogDescription>
          </DialogHeader>
          {action === 'plan' ? (
            <div className='grid gap-4 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label htmlFor='assign-plan'>{t('plan')}</Label>
                <Select value={planId} onValueChange={setPlanId}>
                  <SelectTrigger id='assign-plan' className='w-full'>
                    <SelectValue placeholder={t('choosePlan')} />
                  </SelectTrigger>
                  <SelectContent>
                    {paidPlans.map((plan) => (
                      <SelectItem key={plan.id} value={plan.id}>
                        {plan.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className='space-y-2'>
                <Label htmlFor='assign-cycle'>{t('duration')}</Label>
                <Select value={cycle} onValueChange={(value) => setCycle(value as TBillingCycle)}>
                  <SelectTrigger id='assign-cycle' className='w-full'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {BILLING_CYCLES.map((option) => (
                      <SelectItem key={option} value={option}>
                        {tBilling(`cycle.${option}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ) : null}
          <DialogFooter>
            <Button variant='outline' onClick={() => setAction(null)} disabled={isPending}>
              {tCommon('cancel')}
            </Button>
            <Button
              variant={isDestructive ? 'destructive' : 'default'}
              onClick={confirm}
              disabled={isPending || (action === 'plan' && !planId)}
            >
              {current?.confirm}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
