import { buildRoute } from '@/constants/routes';
import { requestInternal } from '../axios';
import { INTERVIEW_KEYS } from './keys';
import type { ICreateInterviewBody, IInterviewSession, IInterviewStats, IInterviewSummary } from './type';

/** Every interviewer turn and the final feedback wait on the LLM. */
const LLM_REQUEST_TIMEOUT_MS = 5 * 60 * 1000;

export const getInterviewsRequest = async (): Promise<IInterviewSummary[]> => {
  const { data } = await requestInternal.get<IInterviewSummary[]>(INTERVIEW_KEYS.LIST);

  return data;
};

export const getInterviewStatsRequest = async (): Promise<IInterviewStats> => {
  const { data } = await requestInternal.get<IInterviewStats>(INTERVIEW_KEYS.STATS);

  return data;
};

export const getInterviewRequest = async (id: string): Promise<IInterviewSession> => {
  const { data } = await requestInternal.get<IInterviewSession>(buildRoute(INTERVIEW_KEYS.DETAIL, { id }));

  return data;
};

export const createInterviewRequest = async (body: ICreateInterviewBody): Promise<IInterviewSession> => {
  const { data } = await requestInternal.post<IInterviewSession>(INTERVIEW_KEYS.LIST, body);

  return data;
};

/** Send the candidate's answer (or nothing, to open the session) and get the session with the interviewer's reply. */
export const sendInterviewMessageRequest = async ({
  id,
  content,
  locale,
}: {
  id: string;
  content?: string;
  locale: string;
}): Promise<IInterviewSession> => {
  const { data } = await requestInternal.post<IInterviewSession>(
    buildRoute(INTERVIEW_KEYS.MESSAGES, { id }),
    { content, locale },
    { timeout: LLM_REQUEST_TIMEOUT_MS }
  );

  return data;
};

/** Ask for the outline of the interviewer's current question (once per question). */
export const requestInterviewHintRequest = async ({
  id,
  locale,
}: {
  id: string;
  locale: string;
}): Promise<IInterviewSession> => {
  const { data } = await requestInternal.post<IInterviewSession>(
    buildRoute(INTERVIEW_KEYS.HINT, { id }),
    { locale },
    { timeout: LLM_REQUEST_TIMEOUT_MS }
  );

  return data;
};

export const finishInterviewRequest = async ({
  id,
  locale,
}: {
  id: string;
  locale: string;
}): Promise<IInterviewSession> => {
  const { data } = await requestInternal.post<IInterviewSession>(
    buildRoute(INTERVIEW_KEYS.FINISH, { id }),
    { locale },
    { timeout: LLM_REQUEST_TIMEOUT_MS }
  );

  return data;
};
