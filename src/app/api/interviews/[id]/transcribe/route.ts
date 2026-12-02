import type { NextRequest } from 'next/server';

import { VOICE_RECORDING_MAX_BYTES } from '@/api/settings/schema';
import { LOCALES } from '@/i18n/routing';
import { HttpStatus } from '@/enums/enum';
import { requireProfile } from '@/lib/server/auth';
import { getOwnedSession } from '@/lib/server/interview';
import { getAppSettings } from '@/lib/server/settings';
import { assertTranscriptionAllowed, RECORDING_MIME_TYPES, transcribeRecording } from '@/lib/server/transcription';
import { createApiErrorResponse } from '@/utils/api-error';

export const maxDuration = 90;

const refuse = (message: string, code: string, status: number = HttpStatus.BAD_REQUEST) =>
  Response.json({ message, code }, { status });

/** Turn a recorded answer into text. Nothing is stored: the text goes back to the answer box. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await requireProfile();

    if (Number(req.headers.get('content-length') ?? 0) > VOICE_RECORDING_MAX_BYTES + 64 * 1024) {
      return refuse('The recording is too long', 'recording_too_large');
    }

    const session = await getOwnedSession((await params).id, profile.id);

    if (session.status === 'COMPLETED') return refuse('The interview is over', 'interview_completed');
    if ((await getAppSettings()).voiceInput === 'browser') {
      return refuse('Recorded answers are turned off', 'voice_recording_disabled', HttpStatus.FORBIDDEN);
    }

    const form = await req.formData().catch(() => null);
    const file = form?.get('file');
    const locale = String(form?.get('locale') ?? '');
    // "audio/webm;codecs=opus" -> "audio/webm"
    const mimeType = file instanceof File ? file.type.split(';')[0].trim().toLowerCase() : '';

    if (!(file instanceof File) || !file.size) return refuse('A recording is required', 'file_required');
    if (!RECORDING_MIME_TYPES.some((type) => type === mimeType)) {
      return refuse('This audio format is not accepted', 'invalid_type');
    }
    if (file.size > VOICE_RECORDING_MAX_BYTES) return refuse('The recording is too long', 'recording_too_large');

    assertTranscriptionAllowed(profile.id);

    return Response.json({
      text: await transcribeRecording(
        await file.arrayBuffer(),
        mimeType,
        LOCALES.some((code) => code === locale) ? locale : 'en',
        profile.id
      ),
    });
  } catch (error) {
    return createApiErrorResponse(error, 'The recording could not be transcribed');
  }
}
