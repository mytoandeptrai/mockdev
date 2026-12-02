import { buildRoute } from '@/constants/routes';
import { requestInternal } from '../axios';
import { INTERVIEW_KEYS } from './keys';
import type {
  IAdminInterviewListResponse,
  IAdminInterviewSession,
  ICreateInterviewBody,
  IInterviewListParams,
  IInterviewListResponse,
  IInterviewSession,
  IInterviewStats,
  IJobMatchResponse,
} from './type';

/** Every interviewer turn and the final feedback wait on the LLM. */
const LLM_REQUEST_TIMEOUT_MS = 5 * 60 * 1000;

export const getInterviewsRequest = async (params: IInterviewListParams): Promise<IInterviewListResponse> => {
  const { data } = await requestInternal.get<IInterviewListResponse>(INTERVIEW_KEYS.LIST, { params });

  return data;
};

export const deleteInterviewRequest = async (id: string): Promise<void> => {
  await requestInternal.delete(buildRoute(INTERVIEW_KEYS.DETAIL, { id }));
};

export const getAdminInterviewsRequest = async (params: IInterviewListParams): Promise<IAdminInterviewListResponse> => {
  const { data } = await requestInternal.get<IAdminInterviewListResponse>(INTERVIEW_KEYS.ADMIN_LIST, { params });

  return data;
};

export const getAdminInterviewRequest = async (id: string): Promise<IAdminInterviewSession> => {
  const { data } = await requestInternal.get<IAdminInterviewSession>(buildRoute(INTERVIEW_KEYS.ADMIN_DETAIL, { id }));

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

/** One LLM call, plus PDF text extraction when a file is sent. */
const JOB_MATCH_TIMEOUT_MS = 3 * 60 * 1000;

/** Read a job description (pasted text or a PDF) and compare it with the CV, when there is one. */
export const matchJobDescriptionRequest = async ({
  text,
  file,
  resumeId,
  locale,
}: {
  text?: string;
  file?: File;
  resumeId?: string | null;
  locale: string;
}): Promise<IJobMatchResponse> => {
  if (!file) {
    const { data } = await requestInternal.post<IJobMatchResponse>(
      INTERVIEW_KEYS.JOB_MATCH,
      { text, resumeId, locale },
      { timeout: JOB_MATCH_TIMEOUT_MS }
    );

    return data;
  }

  const form = new FormData();

  form.append('file', file);
  form.append('locale', locale);
  if (resumeId) form.append('resumeId', resumeId);

  const { data } = await requestInternal.post<IJobMatchResponse>(INTERVIEW_KEYS.JOB_MATCH, form, {
    timeout: JOB_MATCH_TIMEOUT_MS,
    headers: { 'Content-Type': 'multipart/form-data' },
  });

  return data;
};

/** Upload plus one LLM call. */
const TRANSCRIBE_TIMEOUT_MS = 90 * 1000;

/** Turn a recorded answer into text. */
export const transcribeAnswerRequest = async ({
  id,
  audio,
  locale,
}: {
  id: string;
  audio: Blob;
  locale: string;
}): Promise<{ text: string }> => {
  const form = new FormData();

  form.append('file', audio, 'answer');
  form.append('locale', locale);

  const { data } = await requestInternal.post<{ text: string }>(buildRoute(INTERVIEW_KEYS.TRANSCRIBE, { id }), form, {
    timeout: TRANSCRIBE_TIMEOUT_MS,
    headers: { 'Content-Type': 'multipart/form-data' },
  });

  return data;
};
