import { requestInternal } from '../axios';
import { AUTH_KEYS } from './keys';
import type { ISessionResponse } from './type';

export const logoutRequest = async (): Promise<void> => {
  await requestInternal.post(AUTH_KEYS.LOGOUT);
};

export const getSessionRequest = async (): Promise<ISessionResponse> => {
  const { data } = await requestInternal.get<ISessionResponse>(AUTH_KEYS.SESSION);

  return data;
};
