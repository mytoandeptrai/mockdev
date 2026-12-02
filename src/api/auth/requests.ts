import { requestInternal } from '../axios';
import { AUTH_KEYS } from './keys';
import type { ILoginBody, ILoginResponse, IRegisterBody, IRegisterResponse, ISessionResponse } from './type';

export const loginRequest = async (body: ILoginBody): Promise<ILoginResponse> => {
  const { data } = await requestInternal.post<ILoginResponse>(AUTH_KEYS.LOGIN, body);

  return data;
};

export const registerRequest = async (body: IRegisterBody): Promise<IRegisterResponse> => {
  const { data } = await requestInternal.post<IRegisterResponse>(AUTH_KEYS.REGISTER, body);

  return data;
};

export const logoutRequest = async (): Promise<void> => {
  await requestInternal.post(AUTH_KEYS.LOGOUT);
};

export const getSessionRequest = async (): Promise<ISessionResponse> => {
  const { data } = await requestInternal.get<ISessionResponse>(AUTH_KEYS.SESSION);

  return data;
};
