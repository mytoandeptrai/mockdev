'use client';

import { Eye, EyeOff, Loader } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';

import {
  aiProviderPricesSchema,
  createAiProviderSchema,
  type IAiProvider,
  updateAiProviderSchema,
  useCreateAiProviderMutation,
  useUpdateAiProviderMutation,
} from '@/api/ai-providers';
import { getApiErrorCode } from '@/api/billing';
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

const EMPTY = { name: '', baseUrl: '', model: '', apiKey: '', isEnabled: true, inputPrice: '', outputPrice: '' };

type FormState = typeof EMPTY;
type TextField = Exclude<keyof FormState, 'isEnabled' | 'apiKey'>;

const ERROR_KEYS = {
  endpoint_invalid: 'errors.endpoint',
  key_required: 'errors.keyRequired',
  secret_missing: 'errors.secretMissing',
  too_many_providers: 'errors.tooMany',
} as const;

const isErrorCode = (code: string | undefined): code is keyof typeof ERROR_KEYS =>
  Boolean(code) && Object.hasOwn(ERROR_KEYS, code ?? '');

interface Props {
  open: boolean;
  /** The provider being edited; `null` adds a new one. */
  provider: IAiProvider | null;
  onClose: () => void;
}

export function AiProviderFormDialog({ open, provider, onClose }: Props) {
  const { t } = useTranslations('admin.settings.ai');
  const { t: tCommon } = useTranslations('common');
  const create = useCreateAiProviderMutation();
  const update = useUpdateAiProviderMutation();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [showKey, setShowKey] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isPending = create.isPending || update.isPending;
  const isEnv = provider?.source === 'env';

  useEffect(() => {
    if (!open) return;

    setError(null);
    setShowKey(false);
    setForm(
      provider
        ? {
            name: provider.name,
            baseUrl: provider.baseUrl,
            model: provider.model,
            apiKey: '',
            isEnabled: provider.isEnabled,
            inputPrice: provider.inputPrice?.toString() ?? '',
            outputPrice: provider.outputPrice?.toString() ?? '',
          }
        : EMPTY
    );
  }, [open, provider]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    const savedSchema = isEnv ? aiProviderPricesSchema : updateAiProviderSchema;
    const schema = provider ? savedSchema : createAiProviderSchema;
    const body = schema.safeParse(form);

    if (!body.success) {
      const path = String(body.error.issues[0]?.path[0]);

      if (path.endsWith('Price')) return setError(t('errors.price'));

      return setError(t(path === 'baseUrl' ? 'errors.endpoint' : 'errors.required'));
    }

    try {
      if (isEnv) {
        await update.mutateAsync({
          id: provider.id,
          body: { inputPrice: form.inputPrice, outputPrice: form.outputPrice },
        });
      } else if (provider) await update.mutateAsync({ id: provider.id, body: form });
      else await create.mutateAsync(form);

      toast.success(t('saved'));
      onClose();
    } catch (cause) {
      const code = getApiErrorCode(cause as { details?: unknown });

      setError(t(isErrorCode(code) ? ERROR_KEYS[code] : 'errors.saveFailed'));
    }
  };

  const field = (name: TextField, label: string, placeholder: string, hint?: string) => (
    <div className='space-y-1.5'>
      <Label htmlFor={`ai-provider-${name}`}>{label}</Label>
      <Input
        id={`ai-provider-${name}`}
        value={form[name]}
        placeholder={placeholder}
        autoComplete='off'
        onChange={(event) => setForm((current) => ({ ...current, [name]: event.target.value }))}
      />
      {hint ? <p className='text-muted-foreground text-xs'>{hint}</p> : null}
    </div>
  );

  const priceField = (name: 'inputPrice' | 'outputPrice', label: string) => (
    <div className='space-y-1.5'>
      <Label htmlFor={`ai-provider-${name}`}>{label}</Label>
      <Input
        id={`ai-provider-${name}`}
        inputMode='decimal'
        value={form[name]}
        placeholder='0.00'
        autoComplete='off'
        onChange={(event) => setForm((current) => ({ ...current, [name]: event.target.value }))}
      />
    </div>
  );

  const prices = (
    <div className='space-y-1.5'>
      <div className='grid grid-cols-2 gap-3'>
        {priceField('inputPrice', t('inputPrice'))}
        {priceField('outputPrice', t('outputPrice'))}
      </div>
      <p className='text-muted-foreground text-xs'>{t('priceHint')}</p>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !isPending && onClose()}>
      <DialogContent className='max-h-[90dvh] overflow-y-auto sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>{provider ? t('editTitle', { name: provider.name }) : t('addTitle')}</DialogTitle>
          <DialogDescription>{t(isEnv ? 'envFormHint' : 'formHint')}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className='grid gap-4' noValidate>
          {isEnv ? null : (
            <>
              {field('name', t('name'), 'OpenAI')}
              {field('baseUrl', t('endpoint'), 'https://api.openai.com/v1', t('endpointHint'))}
              {field('model', t('model'), 'gpt-4o-mini')}
              <div className='space-y-1.5'>
                <Label htmlFor='ai-provider-apiKey'>{t('apiKey')}</Label>
                <div className='flex gap-2'>
                  <Input
                    id='ai-provider-apiKey'
                    type={showKey ? 'text' : 'password'}
                    value={form.apiKey}
                    placeholder={provider?.keyMask || 'sk-...'}
                    autoComplete='new-password'
                    onChange={(event) => setForm((current) => ({ ...current, apiKey: event.target.value }))}
                  />
                  <Button
                    type='button'
                    variant='outline'
                    size='icon'
                    aria-label={t(showKey ? 'hideKey' : 'showKey')}
                    onClick={() => setShowKey((current) => !current)}
                  >
                    {showKey ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                  </Button>
                </div>
                <p className='text-muted-foreground text-xs'>{t(provider ? 'apiKeyKeepHint' : 'apiKeyHint')}</p>
              </div>
              <div className='flex items-center gap-3'>
                <Switch
                  id='ai-provider-enabled'
                  checked={form.isEnabled}
                  onCheckedChange={(isEnabled) => setForm((current) => ({ ...current, isEnabled }))}
                />
                <div>
                  <Label htmlFor='ai-provider-enabled'>{t('enabled')}</Label>
                  <p className='text-muted-foreground text-xs'>{t('enabledHint')}</p>
                </div>
              </div>
            </>
          )}
          {prices}
          {error ? (
            <p role='alert' className='text-destructive text-sm'>
              {error}
            </p>
          ) : null}
          <DialogFooter>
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
