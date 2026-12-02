import { z } from 'zod';

import { DIFFICULTIES } from '@/api/questions/type';

export const INTERVIEW_MODES = ['QUICK_15', 'FULL_45'] as const;
export const FEEDBACK_DIMENSIONS = ['accuracy', 'depth', 'star', 'communication'] as const;

export const INTERVIEW_STATUSES = ['PENDING', 'IN_PROGRESS', 'COMPLETED'] as const;

const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);

/** Query of `GET /api/interviews` and `GET /api/admin/interviews` (`search` is admin only: candidate email or name). */
export const interviewListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
  status: z.preprocess(emptyToUndefined, z.enum(INTERVIEW_STATUSES).optional()),
  mode: z.preprocess(emptyToUndefined, z.enum(INTERVIEW_MODES).optional()),
  search: z.preprocess(emptyToUndefined, z.string().trim().max(120).optional()),
});

export const JD_MAX_CHARACTERS = 12_000;
export const JD_MIN_CHARACTERS = 80;
export const JD_LEVELS = ['met', 'partial', 'not_shown'] as const;

const shortList = (max: number) => z.array(z.string().trim().min(1).max(200)).max(max).default([]);

/** How the candidate's CV lines up with a job description (no CV: the requirements and what to review only). */
export const jobMatchSchema = z.object({
  jobTitle: z.string().trim().max(160).default(''),
  /** 0-100, or null when there is no CV to compare with. */
  fitScore: z.coerce.number().min(0).max(100).nullable().default(null),
  summary: z.string().trim().max(800).default(''),
  /** The main things the job asks for: the interview and the feedback go through these. */
  requirements: z.array(z.string().trim().min(1).max(200)).min(1).max(8),
  matchedSkills: shortList(15),
  missingSkills: shortList(15),
  topicsToReview: shortList(8),
});

/** Body of `POST /api/job-descriptions/match` when the JD is pasted (a PDF goes as multipart `file`). */
export const jobMatchRequestSchema = z.object({
  text: z.string().trim().min(JD_MIN_CHARACTERS).max(JD_MAX_CHARACTERS),
  resumeId: z.uuid().nullish(),
  locale: z.string().max(5).default('en'),
});

/** Body of `POST /api/interviews`. */
export const createInterviewSchema = z.object({
  mode: z.enum(INTERVIEW_MODES),
  targetRole: z.string().trim().min(2).max(80),
  targetLevel: z.enum(DIFFICULTIES),
  resumeId: z.uuid().nullish(),
  questionId: z.uuid().nullish(),
  /** Practise a saved question again (takes precedence over `questionId`). */
  savedQuestionId: z.uuid().nullish(),
  /** Optional job description: the interviewer targets what the job asks for. Kept on this interview only. */
  jobDescription: z.string().trim().min(JD_MIN_CHARACTERS).max(JD_MAX_CHARACTERS).nullish(),
  /** The match shown to the candidate before starting, when they asked for one. */
  jobMatch: jobMatchSchema.nullish(),
});

/** Body of `POST /api/interviews/:id/messages`. No `content` = ask the interviewer to open the session. */
export const sendMessageSchema = z.object({
  content: z.string().trim().min(1).max(6000).optional(),
  locale: z.string().max(5).default('en'),
});

/** Body of `POST /api/interviews/:id/hint`. */
export const hintRequestSchema = z.object({ locale: z.string().max(5).default('en') });

/** Outline for the current question: the points to cover, never the answer itself. */
export const hintSchema = z.object({ points: z.array(z.string().trim().min(1).max(240)).min(3).max(4) });

const scoreSchema = z.object({
  /** 0 (no signal) to 10 (outstanding). */
  score: z.coerce.number().min(0).max(10),
  comment: z.string().min(1),
});

/** Rubric feedback generated at wrap-up (stored in `interview_sessions.feedback`). */
export const feedbackSchema = z.object({
  summary: z.string().min(1),
  scores: z.object({ accuracy: scoreSchema, depth: scoreSchema, star: scoreSchema, communication: scoreSchema }),
  /** Each finding quotes the candidate verbatim. */
  evidence: z
    .array(
      z.object({
        dimension: z.enum(FEEDBACK_DIMENSIONS),
        verdict: z.enum(['strength', 'weakness']),
        quote: z.string().min(1),
        comment: z.string().min(1),
      })
    )
    .default([]),
  detailedRoadmap: z
    .array(z.object({ title: z.string().min(1), actions: z.array(z.string().min(1)).min(1).max(6) }))
    .default([]),
  /** Only for interviews with a job description: how the answers covered each main requirement of the job. */
  jobAssessment: z
    .array(
      z.object({
        requirement: z.string().min(1),
        // Anything unexpected from the LLM counts as "not shown" rather than failing the whole feedback.
        level: z.enum(JD_LEVELS).catch('not_shown'),
        comment: z.string().default(''),
      })
    )
    .max(10)
    .default([]),
});
