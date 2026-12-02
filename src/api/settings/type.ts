import type { z } from 'zod';

import type { appSettingsSchema, VOICE_INPUT_MODES } from './schema';

export type TVoiceInputMode = (typeof VOICE_INPUT_MODES)[number];
export type IAppSettings = z.output<typeof appSettingsSchema>;
