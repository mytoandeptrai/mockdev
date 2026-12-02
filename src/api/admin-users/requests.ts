import { buildRoute } from '@/constants/routes';
import { requestInternal } from '../axios';
import { ADMIN_USER_KEYS } from './keys';
import type {
  IAdminUser,
  IAdminUserDetail,
  IAdminUserListParams,
  IAdminUserListResponse,
  IAssignUserPlanBody,
  IUpdateAdminUserBody,
} from './type';

export const getAdminUsersRequest = async (params: IAdminUserListParams): Promise<IAdminUserListResponse> =>
  (await requestInternal.get<IAdminUserListResponse>(ADMIN_USER_KEYS.LIST, { params })).data;

export const getAdminUserRequest = async (id: string): Promise<IAdminUserDetail> =>
  (await requestInternal.get<IAdminUserDetail>(buildRoute(ADMIN_USER_KEYS.DETAIL, { id }))).data;

export const updateAdminUserRequest = async ({ id, ...body }: IUpdateAdminUserBody & { id: string }) =>
  (await requestInternal.patch<IAdminUser>(buildRoute(ADMIN_USER_KEYS.DETAIL, { id }), body)).data;

export const deleteAdminUserRequest = async (id: string): Promise<void> => {
  await requestInternal.delete(buildRoute(ADMIN_USER_KEYS.DETAIL, { id }));
};

export const assignUserPlanRequest = async ({ id, ...body }: IAssignUserPlanBody & { id: string }) =>
  (await requestInternal.put<IAdminUser>(buildRoute(ADMIN_USER_KEYS.PLAN, { id }), body)).data;

/** Back to the default plan: the running paid term ends now and queued ones are dropped. */
export const resetUserPlanRequest = async (id: string) =>
  (await requestInternal.delete<IAdminUser>(buildRoute(ADMIN_USER_KEYS.PLAN, { id }))).data;
