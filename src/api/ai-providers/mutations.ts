import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { IApiError } from '@/types/type';
import { aiProviderQueryKeys } from './keys';
import {
  createAiProviderRequest,
  deleteAiProviderRequest,
  reorderAiProvidersRequest,
  testAiProviderRequest,
  updateAiProviderRequest,
} from './requests';
import type {
  IAiProviderList,
  IAiProviderPricesBody,
  IAiProviderTestResult,
  ICreateAiProviderBody,
  IUpdateAiProviderBody,
} from './type';

/** Every change answers with the whole list, which replaces the cached one. */
const useListMutation = <TVariables>(mutationFn: (variables: TVariables) => Promise<IAiProviderList>) => {
  const queryClient = useQueryClient();

  return useMutation<IAiProviderList, IApiError, TVariables>({
    mutationFn,
    onSuccess: (list) => queryClient.setQueryData(aiProviderQueryKeys.all, list),
  });
};

export const useCreateAiProviderMutation = () => useListMutation<ICreateAiProviderBody>(createAiProviderRequest);

export const useUpdateAiProviderMutation = () =>
  useListMutation<{ id: string; body: IUpdateAiProviderBody | IAiProviderPricesBody }>(updateAiProviderRequest);

export const useDeleteAiProviderMutation = () => useListMutation<string>(deleteAiProviderRequest);

export const useReorderAiProvidersMutation = () => useListMutation<string[]>(reorderAiProvidersRequest);

export const useTestAiProviderMutation = () =>
  useMutation<IAiProviderTestResult, IApiError, string>({ mutationFn: testAiProviderRequest });
