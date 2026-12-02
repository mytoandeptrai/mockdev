import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

const VERSION = 'v1';
const key = (secret: string) => createHash('sha256').update(secret).digest();

/** AES-256-GCM, as `v1:<iv>:<tag>:<ciphertext>` in base64. */
export const encryptSecret = (secret: string, plain: string): string => {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(secret), iv);
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);

  return [VERSION, iv.toString('base64'), cipher.getAuthTag().toString('base64'), data.toString('base64')].join(':');
};

/** `null` when the text was encrypted with another secret or was tampered with. */
export const decryptSecret = (secret: string, encrypted: string): string | null => {
  const [version, iv, tag, data] = encrypted.split(':');

  if (version !== VERSION || !iv || !tag || !data) return null;

  try {
    const decipher = createDecipheriv('aes-256-gcm', key(secret), Buffer.from(iv, 'base64'));

    decipher.setAuthTag(Buffer.from(tag, 'base64'));

    return Buffer.concat([decipher.update(Buffer.from(data, 'base64')), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
};

/** Enough of a key to recognise it, never enough to use it. */
export const maskSecret = (value: string): string =>
  value.length <= 8 ? '••••' : `${value.slice(0, 3)}••••${value.slice(-4)}`;
