'use client';

import { Settings } from 'lucide-react';
import { toast } from 'sonner';

import {
  type TVoiceInputMode,
  useAppSettingsQuery,
  useUpdateAppSettingsMutation,
  VOICE_INPUT_MODES,
  VOICE_RECORDING_MAX_SECONDS,
} from '@/api/settings';
import { PageHeader } from '@/components/common';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useTranslations } from '@/hooks';
import { AiProvidersCard } from './components/ai-providers-card';

/** Site-wide switches an admin changes at run time. */
export default function AdminSettingsPage() {
  const { t } = useTranslations('admin.settings');
  const { data: settings, isError } = useAppSettingsQuery();
  const update = useUpdateAppSettingsMutation();

  const save = (voiceInput: TVoiceInputMode) =>
    update.mutate(
      { voiceInput },
      { onSuccess: () => toast.success(t('saved')), onError: () => toast.error(t('saveFailed')) }
    );

  return (
    <>
      <PageHeader icon={Settings} title={t('title')} description={t('subtitle')} />
      {isError ? <p className='text-destructive text-sm'>{t('loadError')}</p> : null}
      <Card className='max-w-2xl'>
        <CardHeader>
          <CardTitle>{t('voiceInput.title')}</CardTitle>
          <CardDescription>
            {t('voiceInput.description', { minutes: VOICE_RECORDING_MAX_SECONDS / 60 })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RadioGroup
            value={settings?.voiceInput ?? ''}
            onValueChange={(value) => save(value as TVoiceInputMode)}
            disabled={!settings || update.isPending}
            aria-label={t('voiceInput.title')}
          >
            {VOICE_INPUT_MODES.map((mode) => (
              <div key={mode} className='flex items-start gap-3'>
                <RadioGroupItem value={mode} id={`voice-input-${mode}`} className='mt-1' />
                <Label htmlFor={`voice-input-${mode}`} className='flex flex-col items-start gap-1 font-normal'>
                  <span className='font-medium'>{t(`voiceInput.${mode}`)}</span>
                  <span className='text-muted-foreground text-sm leading-snug'>{t(`voiceInput.${mode}Hint`)}</span>
                </Label>
              </div>
            ))}
          </RadioGroup>
        </CardContent>
      </Card>
      <div className='mt-6'>
        <AiProvidersCard />
      </div>
    </>
  );
}
