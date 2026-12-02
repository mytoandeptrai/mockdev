'use client';

import { ArrowDown, ArrowUp, Loader, Pencil, Plus, Trash2, Zap } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import {
  type IAiProvider,
  useAiProvidersQuery,
  useDeleteAiProviderMutation,
  useReorderAiProvidersMutation,
  useTestAiProviderMutation,
} from '@/api/ai-providers';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useTranslations } from '@/hooks';
import { AiProviderFormDialog } from './ai-provider-form-dialog';

/** The LLM providers the app calls, in the order it tries them. */
export function AiProvidersCard() {
  const { t } = useTranslations('admin.settings.ai');
  const { t: tCommon } = useTranslations('common');
  const { data, isError } = useAiProvidersQuery();
  const remove = useDeleteAiProviderMutation();
  const reorder = useReorderAiProvidersMutation();
  const test = useTestAiProviderMutation();
  const [form, setForm] = useState<{ provider: IAiProvider | null } | null>(null);
  const [deleting, setDeleting] = useState<IAiProvider | null>(null);

  const providers = data?.providers ?? [];
  const saved = providers.filter((provider) => provider.source === 'admin');

  const move = (index: number, step: -1 | 1) => {
    const ids = saved.map((provider) => provider.id);

    [ids[index], ids[index + step]] = [ids[index + step], ids[index]];
    reorder.mutate(ids, { onError: () => toast.error(t('errors.saveFailed')) });
  };

  const runTest = (provider: IAiProvider) =>
    test.mutate(provider.id, {
      onSuccess: (result) => {
        if (result.ok) toast.success(t('testOk', { name: provider.name, ms: result.ms }));
        else if (result.status) toast.error(t('testStatus', { name: provider.name, status: result.status }));
        else toast.error(t('testFailed', { name: provider.name }));
      },
      onError: () => toast.error(t('testFailed', { name: provider.name })),
    });

  const confirmDelete = () => {
    if (!deleting) return;

    remove.mutate(deleting.id, {
      onSuccess: () => {
        toast.success(t('deleted'));
        setDeleting(null);
      },
      onError: () => toast.error(t('errors.saveFailed')),
    });
  };

  return (
    <Card className='max-w-4xl'>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
        <CardDescription>{t('description')}</CardDescription>
        <CardAction>
          <Button onClick={() => setForm({ provider: null })} disabled={!data?.canSaveKeys}>
            <Plus aria-hidden />
            {t('add')}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className='space-y-3'>
        {isError ? <p className='text-destructive text-sm'>{t('loadError')}</p> : null}
        {data && !data.canSaveKeys ? (
          <p role='alert' className='text-destructive text-sm'>
            {t('errors.secretMissing')}
          </p>
        ) : null}
        {data && !providers.length ? <p className='text-muted-foreground text-sm'>{t('empty')}</p> : null}
        <ol className='space-y-2'>
          {providers.map((provider, index) => {
            const isSaved = provider.source === 'admin';
            const isTesting = test.isPending && test.variables === provider.id;

            return (
              <li
                key={provider.id}
                className='flex flex-wrap items-center gap-3 rounded-lg border p-3'
                data-testid={`ai-provider-${provider.id}`}
              >
                <span className='text-muted-foreground w-5 text-center text-sm tabular-nums'>{index + 1}</span>
                <div className='min-w-0 flex-1 basis-56 space-y-0.5'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <span className='font-medium'>{provider.name}</span>
                    {isSaved ? null : <Badge variant='outline'>{t('fromEnv')}</Badge>}
                    {provider.isEnabled ? null : <Badge variant='secondary'>{t('disabled')}</Badge>}
                    {isSaved && !provider.keyMask ? <Badge variant='destructive'>{t('keyUnreadable')}</Badge> : null}
                  </div>
                  <p className='text-muted-foreground truncate text-xs'>
                    {provider.model} · {provider.baseUrl}
                  </p>
                  {provider.keyMask ? (
                    <p className='text-muted-foreground font-mono text-xs'>{provider.keyMask}</p>
                  ) : null}
                  <p className='text-muted-foreground text-xs'>
                    {provider.inputPrice === null || provider.outputPrice === null
                      ? t('noPrice')
                      : t('price', { input: provider.inputPrice, output: provider.outputPrice })}
                  </p>
                </div>
                <div className='flex items-center gap-1'>
                  <Button variant='outline' size='sm' onClick={() => runTest(provider)} disabled={test.isPending}>
                    {isTesting ? <Loader className='animate-spin' aria-hidden /> : <Zap aria-hidden />}
                    {t('test')}
                  </Button>
                  {isSaved ? (
                    <>
                      <Button
                        variant='ghost'
                        size='icon'
                        aria-label={t('moveUp', { name: provider.name })}
                        disabled={index === 0 || reorder.isPending}
                        onClick={() => move(index, -1)}
                      >
                        <ArrowUp aria-hidden />
                      </Button>
                      <Button
                        variant='ghost'
                        size='icon'
                        aria-label={t('moveDown', { name: provider.name })}
                        disabled={index === saved.length - 1 || reorder.isPending}
                        onClick={() => move(index, 1)}
                      >
                        <ArrowDown aria-hidden />
                      </Button>
                      <Button
                        variant='ghost'
                        size='icon'
                        aria-label={t('edit', { name: provider.name })}
                        onClick={() => setForm({ provider })}
                      >
                        <Pencil aria-hidden />
                      </Button>
                      <Button
                        variant='ghost'
                        size='icon'
                        aria-label={t('delete', { name: provider.name })}
                        onClick={() => setDeleting(provider)}
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant='ghost'
                      size='icon'
                      aria-label={t('editPrice', { name: provider.name })}
                      onClick={() => setForm({ provider })}
                    >
                      <Pencil aria-hidden />
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        <p className='text-muted-foreground text-xs'>{t('footnote')}</p>
      </CardContent>
      <AiProviderFormDialog open={Boolean(form)} provider={form?.provider ?? null} onClose={() => setForm(null)} />
      <Dialog open={Boolean(deleting)} onOpenChange={(next) => !next && !remove.isPending && setDeleting(null)}>
        <DialogContent className='sm:max-w-md'>
          <DialogHeader>
            <DialogTitle>{t('deleteTitle', { name: deleting?.name ?? '' })}</DialogTitle>
            <DialogDescription>{t('deleteHint')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant='outline' onClick={() => setDeleting(null)} disabled={remove.isPending}>
              {tCommon('cancel')}
            </Button>
            <Button variant='destructive' onClick={confirmDelete} disabled={remove.isPending}>
              {remove.isPending ? <Loader className='animate-spin' aria-hidden /> : null}
              {tCommon('delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
