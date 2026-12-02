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

/**
 * Dictation through the native Web Speech API. `isSupported` is false where the browser has no implementation
 * (Firefox) so the caller can fall back to typing. `onFinal` receives each finished phrase.
 */
export function useSpeechRecognition({ lang, onFinal }: { lang: string; onFinal: (text: string) => void }) {
  const [isSupported, setIsSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<ISpeechRecognition | null>(null);
  const onFinalRef = useRef(onFinal);

  onFinalRef.current = onFinal;

  // Feature detection must run after hydration: the server has no `window`.
  useEffect(() => setIsSupported(getConstructor() !== null), []);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  const start = useCallback(() => {
    const Recognition = getConstructor();

    if (!Recognition || recognitionRef.current) return;

    const recognition = new Recognition();

    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let pending = '';

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const transcript = result[0]?.transcript ?? '';

        if (result.isFinal) onFinalRef.current(transcript.trim());
        else pending += transcript;
      }

      setInterim(pending);
    };
    recognition.onerror = (event) => {
      // "no-speech" and "aborted" are part of normal use, not failures worth showing.
      if (event.error !== 'no-speech' && event.error !== 'aborted') setError(event.error);
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setIsListening(false);
      setInterim('');
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
      setError(null);
      setIsListening(true);
    } catch {
      setError('start-failed');
    }
  }, [lang]);

  useEffect(() => () => recognitionRef.current?.abort(), []);

  return { isSupported, isListening, interim, error, start, stop };
}
