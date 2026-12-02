import { act, renderHook } from '@testing-library/react';
import { vi } from 'vitest';

import { useSpeechRecognition } from '../hooks/use-speech-recognition';

class FakeRecognition {
  static instances: FakeRecognition[] = [];
  onresult: ((event: unknown) => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  start = vi.fn();
  abort = vi.fn();
  stop = vi.fn(() => this.onend?.());

  constructor() {
    FakeRecognition.instances.push(this);
  }
}

const latest = () => FakeRecognition.instances[FakeRecognition.instances.length - 1];
const setup = () => renderHook(() => useSpeechRecognition({ lang: 'vi-VN', onFinal: vi.fn() }));

describe('useSpeechRecognition', () => {
  beforeEach(() => {
    FakeRecognition.instances = [];
    vi.useFakeTimers();
    Object.assign(window, { webkitSpeechRecognition: FakeRecognition });
  });
  afterEach(() => vi.useRealTimers());

  it('keeps listening when the browser closes a session after a pause, until stop is pressed', () => {
    const { result } = setup();

    act(() => result.current.start());
    act(() => {
      vi.advanceTimersByTime(8000);
      latest().onerror?.({ error: 'no-speech' });
      latest().onend?.();
    });

    expect(FakeRecognition.instances).toHaveLength(2);
    expect(result.current.isListening).toBe(true);
    expect(result.current.error).toBeNull();

    act(() => result.current.stop());

    expect(FakeRecognition.instances).toHaveLength(2);
    expect(result.current.isListening).toBe(false);
  });

  it.each([
    ['not-allowed', 'permission'],
    ['network', 'unavailable'],
    ['service-not-allowed', 'unavailable'],
    ['audio-capture', 'no-microphone'],
  ])('stops and reports why on "%s"', (code, kind) => {
    const { result } = setup();

    act(() => result.current.start());
    act(() => {
      latest().onerror?.({ error: code });
      latest().onend?.();
    });

    expect(FakeRecognition.instances).toHaveLength(1);
    expect(result.current.isListening).toBe(false);
    expect(result.current.error).toBe(kind);
  });

  it('gives up instead of reopening forever when sessions close at once', () => {
    const { result } = setup();

    act(() => result.current.start());
    for (let round = 0; round < 3; round += 1) act(() => latest().onend?.());

    expect(FakeRecognition.instances).toHaveLength(3);
    expect(result.current.isListening).toBe(false);
    expect(result.current.error).toBe('failed');
  });
});
