'use client';

import { useCallback, useEffect, useState } from 'react';

/** Read text aloud with the native `window.speechSynthesis`. `isSpeaking` drives the wave animation. */
export function useSpeechSynthesis(lang: string) {
  const [isSupported, setIsSupported] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    setIsSupported('speechSynthesis' in window);

    return () => window.speechSynthesis?.cancel();
  }, []);

  const cancel = useCallback(() => {
    window.speechSynthesis?.cancel();
    setIsSpeaking(false);
  }, []);

  const speak = useCallback(
    (text: string) => {
      if (!('speechSynthesis' in window) || !text) return;

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      const voice = window.speechSynthesis.getVoices().find((entry) => entry.lang.startsWith(lang.slice(0, 2)));

      utterance.lang = lang;
      if (voice) utterance.voice = voice;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    },
    [lang]
  );

  return { isSupported, isSpeaking, speak, cancel };
}
