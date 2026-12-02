'use client';

import { Loader } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';

import {
  createPlanSchema,
  getApiErrorCode,
  type IPlan,
  updatePlanSchema,
  useCreatePlanMutation,
  useUpdatePlanMutation,
} from '@/api/billing';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useTranslations } from '@/hooks';

const EMPTY = {
  code: '',
  name: '',
  description: '',
  priceMonthly: '0',
  priceYearly: '0',
  interviewsPerPeriod: '10',
  cvPerPeriod: '3',
  interviewsPerDay: '',
  sortOrder: '0',
  isActive: true,
};

type FormState = typeof EMPTY;
type TextField = Exclude<keyof FormState, 'isActive'>;

const toForm = (plan: IPlan): FormState => ({
  code: plan.code,
  name: plan.name,
  description: plan.description,
  priceMonthly: String(plan.priceMonthly),
  priceYearly: String(plan.priceYearly),
  interviewsPerPeriod: String(plan.interviewsPerPeriod),
  cvPerPeriod: String(plan.cvPerPeriod),
  interviewsPerDay: plan.interviewsPerDay === null ? '' : String(plan.interviewsPerDay),
  sortOrder: String(plan.sortOrder),
  isActive: plan.isActive,
});

interface Props {
  open: boolean;
  /** The plan being edited; `null` creates a new one. */
  plan: IPlan | null;
  onClose: () => void;
}

export function PlanFormDialog({ open, plan, onClose }: Props) {
  const { t } = useTranslations('billing.admin.plans');
  const { t: tCommon } = useTranslations('common');
  const create = useCreatePlanMutation();
  const update = useUpdatePlanMutation();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const isPending = create.isPending || update.isPending;
  const isDefault = Boolean(plan?.isDefault);

  useEffect(() => {
    if (!open) return;

    setError(null);
    setForm(plan ? toForm(plan) : EMPTY);
  }, [open, plan]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    const body = (plan ? updatePlanSchema : createPlanSchema).safeParse(form);

    if (!body.success) return setError(t('saveFailed'));

    try {
      if (plan) await update.mutateAsync({ id: plan.id, body: form });
      else await create.mutateAsync(form);

      toast.success(t('saved'));
      onClose();
    } catch (cause) {
      setError(
        getApiErrorCode(cause as { details?: unknown }) === 'plan_code_taken' ? t('codeTaken') : t('saveFailed')
      );
    }
  };

  const field = (
    name: TextField,
    label: string,
    options: { numeric?: boolean; hint?: string; disabled?: boolean } = {}
  ) => (
    <div className='space-y-1.5'>
      <Label htmlFor={`plan-${name}`}>{label}</Label>
      <Input
        id={`plan-${name}`}
        value={form[name]}
        inputMode={options.numeric ? 'numeric' : undefined}
        disabled={options.disabled}
        onChange={(event) => setForm((current) => ({ ...current, [name]: event.target.value }))}
      />
      {options.hint ? <p className='text-muted-foreground text-xs'>{options.hint}</p> : null}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !isPending && onClose()}>
      <DialogContent className='max-h-[90dvh] overflow-y-auto sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{plan ? t('editTitle', { name: plan.name }) : t('createTitle')}</DialogTitle>
          <DialogDescription>{isDefault ? t('defaultNote') : t('subtitle')}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className='grid gap-4 sm:grid-cols-2' noValidate>
          {field('code', t('code'), { disabled: Boolean(plan) })}
          {field('name', t('name'))}
          <div className='sm:col-span-2'>{field('description', t('description'))}</div>
          {field('priceMonthly', t('priceMonthly'), { numeric: true, disabled: isDefault })}
          {field('priceYearly', t('priceYearly'), { numeric: true, disabled: isDefault, hint: t('priceYearlyHint') })}
          {field('interviewsPerPeriod', t('interviews'), { numeric: true })}
          {field('cvPerPeriod', t('cv'), { numeric: true })}
          {field('interviewsPerDay', t('perDay'), { numeric: true, hint: t('perDayHint') })}
          {field('sortOrder', t('sortOrder'), { numeric: true })}
          <div className='flex items-center gap-3 sm:col-span-2'>
            <Switch
              id='plan-active'
              checked={form.isActive}
              disabled={isDefault}
              onCheckedChange={(isActive) => setForm((current) => ({ ...current, isActive }))}
            />
            <div>
              <Label htmlFor='plan-active'>{t('active')}</Label>
              <p className='text-muted-foreground text-xs'>{t('activeHint')}</p>
            </div>
          </div>
          {error ? (
            <p role='alert' className='text-destructive text-sm sm:col-span-2'>
              {error}
            </p>
          ) : null}
          <DialogFooter className='sm:col-span-2'>
            <Button type='button' variant='outline' onClick={onClose} disabled={isPending}>
              {tCommon('cancel')}
            </Button>
            <Button type='submit' disabled={isPending}>
              {isPending ? <Loader className='animate-spin' aria-hidden /> : null}
              {tCommon('save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
