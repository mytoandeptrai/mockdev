import type { z } from 'zod';

import type { Difficulty } from '@/api/questions/type';
import type { createInterviewSchema, FEEDBACK_DIMENSIONS, feedbackSchema, INTERVIEW_MODES } from './schema';

export type InterviewMode = (typeof INTERVIEW_MODES)[number];
export type InterviewStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
export type FeedbackDimension = (typeof FEEDBACK_DIMENSIONS)[number];
export type IInterviewFeedback = z.output<typeof feedbackSchema>;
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
  createdAt: string;
}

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
  /** Number of interviewer questions the candidate asked a hint for. */
  hintsUsed: number;
}
