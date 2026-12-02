'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/** Minimal typing of the (prefixed, non-standard) Web Speech recognition API. */
interface ISpeechRecognitionEvent {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}

interface ISpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: ISpeechRecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => ISpeechRecognition;

const getConstructor = (): SpeechRecognitionConstructor | null => {
  if (typeof window === 'undefined') return null;

  const scope = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };

  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
};

/** Why dictation stopped on its own, so the caller can say what to do about it. */
export type SpeechError = 'permission' | 'unavailable' | 'no-microphone' | 'failed';

const ERROR_KINDS: Record<string, SpeechError> = {
  'not-allowed': 'permission',
  // The browser exposes the API but has no speech service behind it (Brave, some Chromium builds).
  'service-not-allowed': 'unavailable',
  network: 'unavailable',
  'language-not-supported': 'unavailable',
  'audio-capture': 'no-microphone',
};

/** A session that ends sooner than this without hearing anything did not really start. */
const MIN_SESSION_MS = 1000;
const MAX_EMPTY_SESSIONS = 3;

/**
 * Dictation through the native Web Speech API. `isSupported` is false where the browser has no implementation
 * (Firefox) so the caller can fall back to typing. `onFinal` receives each finished phrase.
 *
 * The browser ends a session by itself after a pause; listening goes on (a new session is opened) until `stop`
 * is called or the microphone cannot be used.
 */
export function useSpeechRecognition({ lang, onFinal }: { lang: string; onFinal: (text: string) => void }) {
  const [isSupported, setIsSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<SpeechError | null>(null);
  const recognitionRef = useRef<ISpeechRecognition | null>(null);
  const wantedRef = useRef(false);
  const emptySessionsRef = useRef(0);
  const onFinalRef = useRef(onFinal);

  onFinalRef.current = onFinal;

  // Feature detection must run after hydration: the server has no `window`.
  useEffect(() => setIsSupported(getConstructor() !== null), []);

  const fail = useCallback((kind: SpeechError) => {
    wantedRef.current = false;
    setError(kind);
  }, []);

  const open = useCallback(() => {
    const Recognition = getConstructor();

    if (!Recognition) return;

    const recognition = new Recognition();
    const openedAt = Date.now();
    let heard = false;

    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let pending = '';

      heard = true;

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const transcript = result[0]?.transcript ?? '';

        if (result.isFinal) onFinalRef.current(transcript.trim());
        else pending += transcript;
      }

      setInterim(pending);
    };
    recognition.onerror = (event) => {
      // "no-speech" and "aborted" are part of normal use: keep listening.
      if (event.error !== 'no-speech' && event.error !== 'aborted') fail(ERROR_KINDS[event.error] ?? 'failed');
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setInterim('');

      // Sessions that keep closing at once would otherwise reopen forever.
      emptySessionsRef.current = heard || Date.now() - openedAt >= MIN_SESSION_MS ? 0 : emptySessionsRef.current + 1;

      if (wantedRef.current && emptySessionsRef.current >= MAX_EMPTY_SESSIONS) fail('failed');
      if (wantedRef.current) open();
      else setIsListening(false);
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
    } catch {
      fail('failed');
      setIsListening(false);
    }
  }, [lang, fail]);

  const stop = useCallback(() => {
    wantedRef.current = false;
    recognitionRef.current?.stop();
  }, []);

  const start = useCallback(() => {
    if (wantedRef.current || recognitionRef.current) return;

    wantedRef.current = true;
    emptySessionsRef.current = 0;
    setError(null);
    setIsListening(true);
    open();
  }, [open]);

  useEffect(
    () => () => {
      wantedRef.current = false;
      recognitionRef.current?.abort();
    },
    []
  );

  return { isSupported, isListening, interim, error, start, stop };
}
