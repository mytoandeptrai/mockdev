import type { z } from 'zod';

import type { Difficulty } from '@/api/questions/type';
import type { IPaginatedListResponse } from '@/types/type';
import type {
  createInterviewSchema,
  FEEDBACK_DIMENSIONS,
  feedbackSchema,
  JD_LEVELS,
  jobMatchSchema,
  INTERVIEW_MODES,
  INTERVIEW_STATUSES,
} from './schema';

export type InterviewMode = (typeof INTERVIEW_MODES)[number];
export type InterviewStatus = (typeof INTERVIEW_STATUSES)[number];
export type FeedbackDimension = (typeof FEEDBACK_DIMENSIONS)[number];
export type IInterviewFeedback = z.output<typeof feedbackSchema>;
export type IJobMatch = z.output<typeof jobMatchSchema>;
export type JobRequirementLevel = (typeof JD_LEVELS)[number];
/** Answer of `POST /api/job-descriptions/match`: the JD text (extracted from the PDF or as pasted) and its match. */
export interface IJobMatchResponse {
  text: string;
  match: IJobMatch;
}
export type ICreateInterviewBody = z.input<typeof createInterviewSchema>;

/** Stage of the interviewer's script (see `src/lib/server/interview.ts`). */
export type InterviewPhase =
  | 'INTRO'
  | 'DEEP_DIVE'
  | 'SYSTEM_DESIGN'
  | 'BEHAVIORAL'
  | 'QUESTION'
  | 'FOLLOW_UP'
  | 'WRAP_UP';

export interface IInterviewMessage {
  id: string;
  turnIndex: number;
  role: 'AI' | 'USER';
  content: string;
  /** Key points of the hint used on this interviewer turn; empty when no hint was asked. */
  hint: string[];
  createdAt: string;
}

export interface IInterviewStats {
  total: number;
  completed: number;
  /** Mean overall score of the scored interviews, or null when none is scored yet. */
  averageScore: number | null;
  /** Overall score of the latest scored interviews, in the order they were finished: the progress chart. */
  trend: { id: string; completedAt: string; overallScore: number }[];
}

export interface IInterviewListParams {
  page?: number;
  pageSize?: number;
  status?: InterviewStatus;
  mode?: InterviewMode;
  /** Admin list only: part of the candidate's email or name. */
  search?: string;
}

export interface IInterviewSummary {
  id: string;
  mode: InterviewMode;
  targetRole: string;
  targetLevel: Difficulty;
  status: InterviewStatus;
  /** Average of the four rubric scores, when feedback exists. */
  overallScore: number | null;
  questionTitle: string | null;
  /** Number of interviewer questions the candidate took a hint on. */
  hintsUsed: number;
  createdAt: string;
}

export type IInterviewListResponse = IPaginatedListResponse<IInterviewSummary>;

export interface IInterviewCandidate {
  id: string;
  email: string;
  fullName: string | null;
}

/** Admin views carry the candidate the session belongs to. */
export type IAdminInterviewSummary = IInterviewSummary & { user: IInterviewCandidate };
export type IAdminInterviewListResponse = IPaginatedListResponse<IAdminInterviewSummary>;
export type IAdminInterviewSession = IInterviewSession & { user: IInterviewCandidate };

export interface IInterviewSession extends IInterviewSummary {
  messages: IInterviewMessage[];
  feedback: IInterviewFeedback | null;
  /** When the first message was sent: the countdown runs from here. `null` until the interview starts. */
  startedAt: string | null;
  durationMinutes: number;
  phase: InterviewPhase;
  /** 1-based number of the interviewer turn in progress and the scripted total. */
  turn: number;
  totalTurns: number;
  /** The interviewer has said goodbye: only the feedback is left to generate. */
  isWrappedUp: boolean;
  /** The interview was prepared against a job description. */
  hasJobDescription: boolean;
  jobMatch: IJobMatch | null;
}
