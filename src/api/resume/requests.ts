import { requestInternal } from '../axios';
import { RESUME_KEYS } from './keys';
import type { IResume } from './type';

/** Upload + text extraction + LLM analysis: can take a couple of minutes on a long CV. */
const PARSE_TIMEOUT_MS = 5 * 60 * 1000;

/** The most recent analysed CV of the signed-in user, or `null`. */
export const getLatestResumeRequest = async (): Promise<IResume | null> => {
  const { data } = await requestInternal.get<IResume | null>(RESUME_KEYS.LATEST);

  return data;
};

export const parseResumeRequest = async ({ file, locale }: { file: File; locale: string }): Promise<IResume> => {
  const form = new FormData();

  form.append('file', file);
  form.append('locale', locale);

  const { data } = await requestInternal.post<IResume>(RESUME_KEYS.PARSE, form, {
    timeout: PARSE_TIMEOUT_MS,
    headers: { 'Content-Type': 'multipart/form-data' },
  });

  return data;
};
