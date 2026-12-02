import type { NextRequest } from 'next/server';

import { jobMatchRequestSchema } from '@/api/interview/schema';
import { CV_MAX_SIZE_BYTES, CV_MIME_TYPE } from '@/constants/const';
import { HttpStatus } from '@/enums/enum';
import { requireProfile } from '@/lib/server/auth';
import { assertMatchAllowed, cleanJobDescription, matchJobDescription } from '@/lib/server/job-description';
import { prisma } from '@/lib/server/prisma';
import { extractPdfText } from '@/lib/server/resume';
import { createApiErrorResponse } from '@/utils/api-error';

/** PDF parsing plus one LLM call. */
export const maxDuration = 180;

const badRequest = (message: string, code: string) =>
  Response.json({ message, code }, { status: HttpStatus.BAD_REQUEST });

/**
 * Read a job description, pasted (JSON) or as a PDF (multipart), and compare it with one of the user's CVs.
 * Nothing is stored: the text and the match come back to the browser, which sends them when the interview starts.
 */
export async function POST(req: NextRequest) {
  try {
    const profile = await requireProfile();
    let input: { text: string; resumeId?: string | null; locale: string };

    if (req.headers.get('content-type')?.includes('multipart/form-data')) {
      if (Number(req.headers.get('content-length') ?? 0) > CV_MAX_SIZE_BYTES + 1024 * 1024) {
        return badRequest('The file is too large', 'file_too_large');
      }

      const form = await req.formData().catch(() => null);
      const file = form?.get('file');

      if (!(file instanceof File)) return badRequest('A PDF file is required', 'file_required');
      if (file.type !== CV_MIME_TYPE) return badRequest('Only PDF files are accepted', 'invalid_type');
      if (file.size > CV_MAX_SIZE_BYTES) return badRequest('The file is too large', 'file_too_large');

      // Before reading the PDF: parsing costs CPU too.
      assertMatchAllowed(profile.id);

      const body = jobMatchRequestSchema.safeParse({
        text: await extractPdfText(await file.arrayBuffer()),
        resumeId: form?.get('resumeId') || undefined,
        locale: form?.get('locale') || undefined,
      });

      if (!body.success) return badRequest('The job description is too short', 'jd_too_short');

      input = body.data;
    } else {
      const body = jobMatchRequestSchema.safeParse(await req.json().catch(() => null));

      if (!body.success) return badRequest('A job description of at least 80 characters is required', 'jd_too_short');

      assertMatchAllowed(profile.id);
      input = body.data;
    }

    const text = cleanJobDescription(input.text);
    // Only a CV the user owns is compared.
    const resume = input.resumeId
      ? await prisma.resume.findFirst({
          where: { id: input.resumeId, userId: profile.id },
          select: { parsedData: true },
        })
      : null;

    return Response.json({
      text,
      match: await matchJobDescription(text, resume?.parsedData, input.locale, profile.id),
    });
  } catch (error) {
    return createApiErrorResponse(error, 'Failed to analyse the job description');
  }
}
