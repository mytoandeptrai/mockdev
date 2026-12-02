import { buildRoute } from '@/constants/routes';
import { requestInternal } from '../axios';
import { QUESTION_KEYS } from './keys';
import type { IQuestionBody, IQuestionPatch } from './schema';
import type { IIngestionResult, IQuestion, IQuestionListParams, IQuestionListResponse } from './type';

/** Ingestion crawls GitHub and calls the LLM several times: allow it far longer than a normal request. */
const INGESTION_TIMEOUT_MS = 10 * 60 * 1000;

export const getQuestionsRequest = async (params: IQuestionListParams): Promise<IQuestionListResponse> => {
  const { data } = await requestInternal.get<IQuestionListResponse>(QUESTION_KEYS.LIST, { params });

  return data;
};

export const getQuestionRequest = async (id: string): Promise<IQuestion> => {
  const { data } = await requestInternal.get<IQuestion>(buildRoute(QUESTION_KEYS.DETAIL, { id }));

  return data;
};

export const getSubCategoriesRequest = async (category?: string): Promise<string[]> => {
  const { data } = await requestInternal.get<string[]>(QUESTION_KEYS.SUB_CATEGORIES, { params: { category } });

  return data;
};

export const getAdminQuestionsRequest = async (params: IQuestionListParams): Promise<IQuestionListResponse> => {
  const { data } = await requestInternal.get<IQuestionListResponse>(QUESTION_KEYS.ADMIN_LIST, { params });

  return data;
};

export const getAdminQuestionRequest = async (id: string): Promise<IQuestion> => {
  const { data } = await requestInternal.get<IQuestion>(buildRoute(QUESTION_KEYS.ADMIN_DETAIL, { id }));

  return data;
};

export const createQuestionRequest = async (body: IQuestionBody): Promise<IQuestion> => {
  const { data } = await requestInternal.post<IQuestion>(QUESTION_KEYS.ADMIN_LIST, body);

  return data;
};

export const updateQuestionRequest = async ({ id, body }: { id: string; body: IQuestionPatch }): Promise<IQuestion> => {
  const { data } = await requestInternal.patch<IQuestion>(buildRoute(QUESTION_KEYS.ADMIN_DETAIL, { id }), body);

  return data;
};

export const deleteQuestionRequest = async (id: string): Promise<void> => {
  await requestInternal.delete(buildRoute(QUESTION_KEYS.ADMIN_DETAIL, { id }));
};

export const runIngestionRequest = async (): Promise<IIngestionResult> => {
  const { data } = await requestInternal.post<IIngestionResult>(QUESTION_KEYS.ADMIN_INGESTION, undefined, {
    timeout: INGESTION_TIMEOUT_MS,
  });

  return data;
};
