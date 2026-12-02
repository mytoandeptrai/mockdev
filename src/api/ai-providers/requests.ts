import { requestInternal } from '@/api';
import { AI_PROVIDER_KEYS } from './keys';
import type {
  IAiProviderList,
  IAiProviderPricesBody,
  IAiProviderTestResult,
  ICreateAiProviderBody,
  IUpdateAiProviderBody,
} from './type';

const path = (template: string, id: string) => template.replace(':id', encodeURIComponent(id));

export const getAiProvidersRequest = async (): Promise<IAiProviderList> =>
  (await requestInternal.get<IAiProviderList>(AI_PROVIDER_KEYS.LIST)).data;

export const createAiProviderRequest = async (body: ICreateAiProviderBody): Promise<IAiProviderList> =>
  (await requestInternal.post<IAiProviderList>(AI_PROVIDER_KEYS.LIST, body)).data;

export const updateAiProviderRequest = async ({
  id,
  body,
}: {
  id: string;
  /** Environment providers take prices only. */
  body: IUpdateAiProviderBody | IAiProviderPricesBody;
}): Promise<IAiProviderList> =>
  (await requestInternal.patch<IAiProviderList>(path(AI_PROVIDER_KEYS.DETAIL, id), body)).data;

export const deleteAiProviderRequest = async (id: string): Promise<IAiProviderList> =>
  (await requestInternal.delete<IAiProviderList>(path(AI_PROVIDER_KEYS.DETAIL, id))).data;

export const reorderAiProvidersRequest = async (ids: string[]): Promise<IAiProviderList> =>
  (await requestInternal.put<IAiProviderList>(AI_PROVIDER_KEYS.ORDER, { ids })).data;

export const testAiProviderRequest = async (id: string): Promise<IAiProviderTestResult> =>
  (await requestInternal.post<IAiProviderTestResult>(path(AI_PROVIDER_KEYS.TEST, id))).data;
