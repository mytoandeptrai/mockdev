import type { z } from 'zod';

import type { Difficulty, QuestionCategory } from '@/api/questions/type';
import type { IPaginatedListResponse } from '@/types/type';
import type { SAVED_STATUSES, saveQuestionSchema, updateSavedQuestionSchema } from './schema';

export type SavedStatus = (typeof SAVED_STATUSES)[number];

export interface ISavedQuestion {
  id: string;
  /** `BANK`: saved from the question bank. `INTERVIEW`: an interviewer question from one of the user's sessions. */
  source: 'BANK' | 'INTERVIEW';
  prompt: string;
  /** What the user answered in the interview. */
  answer: string | null;
  /** The hint the user took during the interview. */
  hint: string[];
  /** Points a strong answer covers. Empty until generated. */
  outline: string[];
  /** The outline can be generated now (interview questions only, once the interview is over). */
  canOutline: boolean;
  note: string;
  status: SavedStatus;
  /** Still-existing bank question behind a `BANK` entry: opens the full detail (traps, answer guideline). */
  question: { id: string; category: QuestionCategory; difficulty: Difficulty } | null;
  /** Still-existing interview the question was asked in. */
  sessionId: string | null;
  createdAt: string;
}

export type ISavedQuestionListResponse = IPaginatedListResponse<ISavedQuestion>;

/** Which sources the user already saved: lets the UI show "saved" on bank questions and transcript messages. */
export type ISavedRef = { id: string; questionId: string | null; messageId: string | null };

export interface ISavedListParams {
  page?: number;
  pageSize?: number;
  status?: SavedStatus;
}

export type ISaveQuestionBody = z.input<typeof saveQuestionSchema>;
export type IUpdateSavedQuestionBody = z.input<typeof updateSavedQuestionSchema>;
