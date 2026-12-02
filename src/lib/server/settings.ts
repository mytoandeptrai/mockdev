import { appSettingsSchema, DEFAULT_VOICE_INPUT_MODE, VOICE_INPUT_MODES } from '@/api/settings/schema';
import type { IAppSettings, TVoiceInputMode } from '@/api/settings/type';
import { prisma } from '@/lib/server/prisma';

const VOICE_INPUT_KEY = 'voice_input';

const isVoiceInputMode = (value: unknown): value is TVoiceInputMode => VOICE_INPUT_MODES.some((mode) => mode === value);

/** Site-wide settings; a setting nobody saved yet has its default. */
export const getAppSettings = async (): Promise<IAppSettings> => {
  const row = await prisma.appSetting.findUnique({ where: { key: VOICE_INPUT_KEY } });

  return { voiceInput: isVoiceInputMode(row?.value) ? row.value : DEFAULT_VOICE_INPUT_MODE };
};

export const updateAppSettings = async (input: IAppSettings): Promise<IAppSettings> => {
  const { voiceInput } = appSettingsSchema.parse(input);

  await prisma.appSetting.upsert({
    where: { key: VOICE_INPUT_KEY },
    create: { key: VOICE_INPUT_KEY, value: voiceInput },
    update: { value: voiceInput },
  });

  return { voiceInput };
};
