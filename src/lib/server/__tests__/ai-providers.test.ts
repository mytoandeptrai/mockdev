import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/server/prisma', () => ({ prisma: {} }));

import { isPublicEndpoint } from '../ai-providers';
import { decryptSecret, encryptSecret, maskSecret } from '../secret-box';

describe('secret box', () => {
  it('reads back what it encrypted, with a different ciphertext each time', () => {
    const first = encryptSecret('secret-one-secret-one', 'sk-test-123');

    expect(first).not.toContain('sk-test-123');
    expect(first).not.toBe(encryptSecret('secret-one-secret-one', 'sk-test-123'));
    expect(decryptSecret('secret-one-secret-one', first)).toBe('sk-test-123');
  });

  it('refuses another secret, a changed ciphertext and plain text', () => {
    const encrypted = encryptSecret('secret-one-secret-one', 'sk-test-123');
    const parts = encrypted.split(':');

    expect(decryptSecret('secret-two-secret-two', encrypted)).toBeNull();
    expect(decryptSecret('secret-one-secret-one', [...parts.slice(0, 3), 'AAAA'].join(':'))).toBeNull();
    expect(decryptSecret('secret-one-secret-one', 'sk-test-123')).toBeNull();
  });

  it('masks a key down to its ends', () => {
    expect(maskSecret('sk-abcdefghijklmnop')).toBe('sk-••••mnop');
    expect(maskSecret('short')).toBe('••••');
  });
});

describe('isPublicEndpoint', () => {
  it.each([
    'https://api.openai.com/v1',
    'https://generativelanguage.googleapis.com/v1beta/openai',
    'https://8.8.8.8/v1',
  ])('allows %s', (url) => expect(isPublicEndpoint(url)).toBe(true));

  it.each([
    'http://api.openai.com/v1',
    'https://localhost/v1',
    'https://127.0.0.1/v1',
    'https://10.0.0.5/v1',
    'https://169.254.169.254/latest',
    'https://192.168.1.1',
    'https://172.20.0.1',
    'https://[::1]/v1',
    'https://intranet/v1',
    'https://db.internal/v1',
    'https://user:pass@api.openai.com/v1',
    'not a url',
  ])('refuses %s', (url) => expect(isPublicEndpoint(url)).toBe(false));
});
