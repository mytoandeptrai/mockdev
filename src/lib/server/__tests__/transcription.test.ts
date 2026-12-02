import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/server/prisma', () => ({ prisma: {} }));

import { assertTranscriptionAllowed } from '../transcription';

describe('assertTranscriptionAllowed', () => {
  it('allows 60 recordings an hour per user, then refuses until the window moves on', () => {
    const start = 1_000_000;

    for (let count = 0; count < 60; count += 1) assertTranscriptionAllowed('user-a', start + count);

    expect(() => assertTranscriptionAllowed('user-a', start + 100)).toThrow(
      expect.objectContaining({ status: 429, errorCode: 'voice_rate_limit' })
    );
    expect(() => assertTranscriptionAllowed('user-b', start + 100)).not.toThrow();
    expect(() => assertTranscriptionAllowed('user-a', start + 60 * 60 * 1000 + 1)).not.toThrow();
  });
});
