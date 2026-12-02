import { z } from 'zod';

/**
 * How candidates dictate an answer:
 * - `browser`: the browser's own speech recognition (free; Chrome, Edge and Safari only);
 * - `gemini`: the answer is recorded and transcribed by the LLM (every browser, one LLM call per recording);
 * - `auto`: the browser where it works, a recording elsewhere.
 */
export const VOICE_INPUT_MODES = ['browser', 'gemini', 'auto'] as const;
export const DEFAULT_VOICE_INPUT_MODE = 'browser';

/** Longest recording sent for transcription. */
export const VOICE_RECORDING_MAX_SECONDS = 180;
/** Below the 4.5 MB request cap of Vercel functions. */
export const VOICE_RECORDING_MAX_BYTES = 4 * 1024 * 1024;

export const appSettingsSchema = z.object({ voiceInput: z.enum(VOICE_INPUT_MODES) });
