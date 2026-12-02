import { buildRoute } from '@/constants/routes';
import { requestInternal } from '../axios';
import { SAVED_KEYS } from './keys';
import type {
  ISavedListParams,
  ISavedQuestion,
  ISavedQuestionListResponse,
  ISavedRef,
  ISaveQuestionBody,
  IUpdateSavedQuestionBody,
} from './type';

export const getSavedQuestionsRequest = async (params: ISavedListParams): Promise<ISavedQuestionListResponse> => {
  const { data } = await requestInternal.get<ISavedQuestionListResponse>(SAVED_KEYS.LIST, { params });

  return data;
};

export const getSavedRefsRequest = async (): Promise<ISavedRef[]> => {
  const { data } = await requestInternal.get<ISavedRef[]>(SAVED_KEYS.REFS);

  return data;
};

export const getSavedQuestionRequest = async (id: string): Promise<ISavedQuestion> => {
  const { data } = await requestInternal.get<ISavedQuestion>(buildRoute(SAVED_KEYS.DETAIL, { id }));

  return data;
};

export const saveQuestionRequest = async (body: ISaveQuestionBody): Promise<ISavedQuestion> => {
  const { data } = await requestInternal.post<ISavedQuestion>(SAVED_KEYS.LIST, body);

  return data;
};

export const updateSavedQuestionRequest = async ({
  id,
  ...body
}: IUpdateSavedQuestionBody & { id: string }): Promise<ISavedQuestion> => {
  const { data } = await requestInternal.patch<ISavedQuestion>(buildRoute(SAVED_KEYS.DETAIL, { id }), body);

  return data;
};

export const deleteSavedQuestionRequest = async (id: string): Promise<void> => {
  await requestInternal.delete(buildRoute(SAVED_KEYS.DETAIL, { id }));
};

export const generateSavedOutlineRequest = async ({ id, locale }: { id: string; locale: string }) => {
  const { data } = await requestInternal.post<ISavedQuestion>(buildRoute(SAVED_KEYS.OUTLINE, { id }), { locale });

  return data;
};
