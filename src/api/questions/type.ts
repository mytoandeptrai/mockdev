import type { IPaginatedListResponse } from '@/types/type';

export const QUESTION_CATEGORIES = ['FRONTEND', 'BACKEND', 'SYSTEM_DESIGN', 'CS_FUNDAMENTALS', 'BEHAVIORAL'] as const;
export const DIFFICULTIES = ['JUNIOR', 'MID', 'SENIOR'] as const;
export const QUESTION_STATUSES = ['DRAFT', 'PENDING_REVIEW', 'APPROVED', 'ARCHIVED'] as const;

export type QuestionCategory = (typeof QUESTION_CATEGORIES)[number];
export type Difficulty = (typeof DIFFICULTIES)[number];
export type QuestionStatus = (typeof QUESTION_STATUSES)[number];

export interface IQuestion {
  id: string;
  title: string;
  category: QuestionCategory;
  subCategory: string | null;
  difficulty: Difficulty;
  contentMarkdown: string;
  sampleAnswer: string | null;
  trapPoints: string[];
  tags: string[];
  sourceUrl: string | null;
  status: QuestionStatus;
  createdAt: string;
  updatedAt: string;
}

/** Row of the list endpoints: the long Markdown fields are only sent by the detail endpoint. */
export type IQuestionListItem = Omit<IQuestion, 'contentMarkdown' | 'sampleAnswer'>;

export interface IQuestionListParams {
  page?: number;
  pageSize?: number;
  category?: QuestionCategory;
  subCategory?: string;
  difficulty?: Difficulty;
  search?: string;
  /** Admin list only: learners always get `APPROVED`. */
  status?: QuestionStatus;
}

export type IQuestionListResponse = IPaginatedListResponse<IQuestionListItem>;

export interface IIngestionResult {
  crawled: number;
  generated: number;
  inserted: number;
  duplicates: number;
  total: number;
}
