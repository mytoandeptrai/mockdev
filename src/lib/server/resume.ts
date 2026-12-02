import 'server-only';

import { extractText, getDocumentProxy } from 'unpdf';

import { resumeAnalysisSchema } from '@/api/resume/schema';
import type { IResume, IResumeAnalysis } from '@/api/resume/type';
import type { Resume } from '@/generated/prisma/client';
import { chatCompletionJson } from '@/lib/server/llm';

/** Keeps the prompt bounded: a CV longer than this is almost certainly padded. */
const MAX_CV_CHARACTERS = 24_000;

export const LANGUAGE_NAMES: Record<string, string> = { en: 'English', vi: 'Vietnamese' };

/** Storage path is `<userId>/<uuid>-<file name>`: recover the name the user uploaded. */
export const fileNameFromPath = (path: string): string =>
  path
    .split('/')
    .pop()
    ?.replace(/^[0-9a-f-]{36}-/, '') ?? path;

export const serializeResume = (resume: Resume): IResume => {
  const parsed = resumeAnalysisSchema.safeParse(resume.parsedData);

  return {
    id: resume.id,
    fileName: fileNameFromPath(resume.fileUrl),
    parsedData: parsed.success ? parsed.data : null,
    createdAt: resume.createdAt.toISOString(),
  };
};

/** Plain text of a PDF. Throws a 422 when there is no text layer (a scanned image). */
export const extractPdfText = async (buffer: ArrayBuffer): Promise<string> => {
  let text: string;

  try {
    const pdf = await getDocumentProxy(new Uint8Array(buffer));

    ({ text } = await extractText(pdf, { mergePages: true }));
  } catch {
    throw { status: 422, message: 'The file is not a readable PDF', code: 'unreadable_pdf' };
  }

  const cleaned = text
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (cleaned.length < 200) throw { status: 422, message: 'No text found in the PDF', code: 'empty_pdf' };

  return cleaned.slice(0, MAX_CV_CHARACTERS);
};

const SYSTEM_PROMPT = `You are a pragmatic Staff Engineer screening a CV before a technical interview.
Extract facts from the CV only: never invent projects, technologies or numbers.
Answer with JSON only, in this exact shape:
{
  "summary": "2 sentences on the candidate's profile and seniority",
  "techStack": ["technology", ...],
  "projects": [{"name": "", "role": "", "description": "1-2 sentences", "technologies": [""]}],
  "metrics": ["quantified claim quoted or paraphrased from the CV", ...],
  "redFlags": ["potential weakness, vague claim or likely exaggeration an interviewer will probe", ...],
  "roadmap": {
    "projectDeepDive": {"focus": "", "topics": [""], "sampleQuestions": [""]},
    "systemDesign": {"focus": "", "topics": [""], "sampleQuestions": [""]},
    "behavioralStar": {"focus": "", "topics": [""], "sampleQuestions": [""]}
  }
}
The roadmap is a 3-pillar interview preparation plan tailored to THIS candidate:
- projectDeepDive: which of their projects/claims to rehearse and which trade-offs and failure scenarios to be ready for.
- systemDesign: architecture topics matching their stack and seniority.
- behavioralStar: stories to prepare in the STAR format (Situation, Task, Action, Result), based on their experience.
Each pillar: "focus" is one sentence, "topics" are 3-6 concrete actions, "sampleQuestions" are 2-4 likely questions.`;

/** One LLM call: structured CV extraction plus the 3-pillar preparation roadmap, validated with Zod. */
export const analyzeResume = async (rawText: string, locale: string, userId: string): Promise<IResumeAnalysis> =>
  chatCompletionJson(
    [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: `Write every free-text value in ${LANGUAGE_NAMES[locale] ?? 'English'} (keep technology names as they are).\n\nCV:\n"""\n${rawText}\n"""`,
      },
    ],
    resumeAnalysisSchema,
    { temperature: 0.2, usage: { feature: 'resume', userId } }
  );
