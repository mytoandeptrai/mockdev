'use client';

import { useEffect, useState } from 'react';

/** Seconds left until `startedAt + durationMinutes`. `null` while the interview has not started. */
export function useCountdown(startedAt: string | null, durationMinutes: number, isRunning: boolean): number | null {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!startedAt || !isRunning) return;

    setNow(Date.now());

    const timer = setInterval(() => setNow(Date.now()), 1000);

    return () => clearInterval(timer);
  }, [startedAt, isRunning]);

  if (!startedAt) return null;

  return Math.max(0, Math.round((new Date(startedAt).getTime() + durationMinutes * 60_000 - now) / 1000));
}

export const formatClock = (seconds: number): string =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
