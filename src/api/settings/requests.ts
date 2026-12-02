import { requestInternal } from '@/api';
import { SETTINGS_KEYS } from './keys';
import type { IAppSettings } from './type';

export const getAppSettingsRequest = async (): Promise<IAppSettings> =>
  (await requestInternal.get<IAppSettings>(SETTINGS_KEYS.DETAIL)).data;

export const updateAppSettingsRequest = async (body: IAppSettings): Promise<IAppSettings> =>
  (await requestInternal.put<IAppSettings>(SETTINGS_KEYS.ADMIN, body)).data;
