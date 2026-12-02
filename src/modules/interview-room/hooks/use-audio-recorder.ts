'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import type { SpeechError } from './use-speech-recognition';

/** First one the browser can record (Safari only has MP4). */
const MIME_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
/** Speech stays clear at this rate and three minutes stay well under the upload cap. */
const BITS_PER_SECOND = 32_000;

const ERROR_KINDS: Record<string, SpeechError> = {
  NotAllowedError: 'permission',
  SecurityError: 'permission',
  NotFoundError: 'no-microphone',
};

/**
 * Record the microphone until `stop` is called or `maxSeconds` pass; `onDone` then receives the recording.
 * Leaving the page drops a recording in progress.
 */
export function useAudioRecorder({ maxSeconds, onDone }: { maxSeconds: number; onDone: (audio: Blob) => void }) {
  const [isSupported, setIsSupported] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<SpeechError | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const startingRef = useRef(false);
  const mountedRef = useRef(true);
  const onDoneRef = useRef(onDone);

  onDoneRef.current = onDone;

  // Feature detection must run after hydration: the server has no `window`.
  useEffect(() => {
    setIsSupported(Boolean(navigator.mediaDevices?.getUserMedia) && typeof MediaRecorder !== 'undefined');
  }, []);

  const stop = useCallback(() => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
  }, []);

  const start = useCallback(async () => {
    if (startingRef.current || recorderRef.current) return;

    startingRef.current = true;
    setError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const release = () => {
        for (const track of stream.getTracks()) track.stop();
      };

      if (!mountedRef.current) return release();

      const mimeType = MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: BITS_PER_SECOND });
      const chunks: Blob[] = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      recorder.onerror = () => setError('failed');
      recorder.onstop = () => {
        release();
        recorderRef.current = null;

        if (!mountedRef.current) return;

        setIsRecording(false);
        if (chunks.length) onDoneRef.current(new Blob(chunks, { type: recorder.mimeType || mimeType }));
      };

      recorder.start();
      recorderRef.current = recorder;
      setSeconds(0);
      setIsRecording(true);
    } catch (cause) {
      setError(ERROR_KINDS[cause instanceof Error ? cause.name : ''] ?? 'failed');
    } finally {
      startingRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (!isRecording) return;

    const timer = window.setInterval(() => setSeconds((current) => current + 1), 1000);

    return () => window.clearInterval(timer);
  }, [isRecording]);

  useEffect(() => {
    if (isRecording && seconds >= maxSeconds) stop();
  }, [isRecording, seconds, maxSeconds, stop]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      stop();
    };
  }, [stop]);

  return { isSupported, isRecording, seconds, error, start, stop };
}
