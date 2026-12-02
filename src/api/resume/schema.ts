import { z } from 'zod';

const pillarSchema = z.object({
  /** Why this pillar matters for this candidate. */
  focus: z.string().min(1),
  /** Concrete things to prepare, most important first. */
  topics: z.array(z.string().min(1)).min(1).max(8),
  /** Questions an interviewer is likely to ask. */
  sampleQuestions: z.array(z.string().min(1)).max(6).default([]),
});

/** What the LLM must extract from a CV. Also validates `resumes.parsedData` when it is read back. */
export const resumeAnalysisSchema = z.object({
  summary: z.string().default(''),
  techStack: z.array(z.string().min(1)).max(40).default([]),
  projects: z
    .array(
      z.object({
        name: z.string().min(1),
        role: z.string().nullish(),
        description: z.string().default(''),
        technologies: z.array(z.string()).default([]),
      })
    )
    .max(12)
    .default([]),
  /** Quantified claims found in the CV ("reduced latency by 40%"). */
  metrics: z.array(z.string().min(1)).max(20).default([]),
  /** Potential weaknesses or exaggerations an interviewer will probe. */
  redFlags: z.array(z.string().min(1)).max(12).default([]),
  roadmap: z.object({
    projectDeepDive: pillarSchema,
    systemDesign: pillarSchema,
    behavioralStar: pillarSchema,
  }),
});

export const ROADMAP_PILLARS = ['projectDeepDive', 'systemDesign', 'behavioralStar'] as const;
