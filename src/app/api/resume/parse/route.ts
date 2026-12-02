import type { NextRequest } from 'next/server';

import { CV_MAX_SIZE_BYTES, CV_MIME_TYPE } from '@/constants/const';
import { env } from '@/constants/env';
import { HttpStatus } from '@/enums/enum';
import { UsageKind } from '@/generated/prisma/enums';
import { requireProfile } from '@/lib/server/auth';
import { consumeUsage, refundUsage } from '@/lib/server/billing/entitlements';
import { prisma } from '@/lib/server/prisma';
import { analyzeResume, extractPdfText, serializeResume } from '@/lib/server/resume';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createApiErrorResponse } from '@/utils/api-error';

/** PDF parsing plus one LLM call. */
export const maxDuration = 300;

const badRequest = (message: string, code: string) =>
  Response.json({ message, code }, { status: HttpStatus.BAD_REQUEST });

/**
 * Upload a CV: store the PDF in the private bucket (under the user's own folder, enforced by storage policies),
 * extract its text server-side, then let the LLM produce the structured analysis and the prep roadmap.
 */
export async function POST(req: NextRequest) {
  let usageId: string | null = null;
  let isStored = false;

  try {
    const profile = await requireProfile();

    // Reject oversized uploads before buffering the body (1 MB of slack for the multipart envelope).
    if (Number(req.headers.get('content-length') ?? 0) > CV_MAX_SIZE_BYTES + 1024 * 1024) {
      return badRequest('The file is too large', 'file_too_large');
    }

    const form = await req.formData().catch(() => null);
    const file = form?.get('file');
    const locale = String(form?.get('locale') ?? 'en');

    if (!(file instanceof File)) return badRequest('A PDF file is required', 'file_required');
    if (file.type !== CV_MIME_TYPE) return badRequest('Only PDF files are accepted', 'invalid_type');
    if (file.size > CV_MAX_SIZE_BYTES) return badRequest('The file is too large', 'file_too_large');

    const buffer = await file.arrayBuffer();
    // Parse first: an unreadable file is rejected before anything is stored.
    const rawText = await extractPdfText(buffer.slice(0));

    // Analyse before storing: a failed analysis must not leave an orphaned file in the bucket.
    // Charged before the LLM call and given back if no analysis comes out of it.
    usageId = await consumeUsage(profile, UsageKind.CV);

    const parsedData = await analyzeResume(rawText, locale, profile.id);

    const safeName = file.name.replace(/[^\w.-]+/g, '_').slice(-80) || 'cv.pdf';
    const path = `${profile.id}/${crypto.randomUUID()}-${safeName}`;
    const supabase = await createSupabaseServerClient();
    const bucket = supabase.storage.from(env.SUPABASE_STORAGE_BUCKET_CV);
    const { error: uploadError } = await bucket.upload(path, buffer, { contentType: CV_MIME_TYPE, upsert: false });

    if (uploadError) {
      await refundUsage(usageId);

      return Response.json(
        { message: `Upload failed: ${uploadError.message}`, code: 'upload_failed' },
        { status: HttpStatus.BAD_GATEWAY }
      );
    }

    const resume = await prisma.resume
      .create({ data: { userId: profile.id, fileUrl: path, rawText, parsedData } })
      .catch(async (error) => {
        await bucket.remove([path]);
        throw error;
      });

    isStored = true;

    return Response.json(serializeResume(resume), { status: HttpStatus.CREATED });
  } catch (error) {
    if (!isStored) await refundUsage(usageId).catch(() => undefined);

    return createApiErrorResponse(error, 'Failed to analyse the resume');
  }
}
