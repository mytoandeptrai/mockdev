import type { z } from 'zod';

import type { resumeAnalysisSchema } from './schema';

/** Structured CV analysis produced by the LLM (stored in `resumes.parsedData`). */
export type IResumeAnalysis = z.output<typeof resumeAnalysisSchema>;

export interface IResume {
  id: string;
  /** Original file name, shown so the user recognises the CV. */
  fileName: string;
  parsedData: IResumeAnalysis | null;
  createdAt: string;
}
