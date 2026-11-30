'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export function useIframePreview(isOpen: boolean, src: string) {
  const [iframeKey, setIframeKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const setProgress = useCallback((progress: number, opacity = 1) => {
    const bar = progressBarRef.current;
    if (bar) {
      bar.style.transform = `scaleX(${progress})`;
      bar.style.opacity = String(opacity);
    }
  }, []);

  const finish = useCallback((failed: boolean) => {
    clearTimers();
    setIsLoading(false);
    setHasError(failed);
    setProgress(1);
    timers.current = [setTimeout(() => setProgress(1, 0), 200)];
  }, [clearTimers, setProgress]);

  useEffect(() => {
    if (!isOpen) return;

    setHasError(false);
    setIsLoading(true);
    setProgress(0);
    timers.current = [
      setTimeout(() => setProgress(0.3), 60),
      setTimeout(() => setProgress(0.65), 350),
      setTimeout(() => setProgress(0.85), 850),
      setTimeout(() => finish(true), src ? 15000 : 0),
    ];

    return clearTimers;
  }, [isOpen, src, iframeKey, clearTimers, finish, setProgress]);

  const refresh = () => {
    clearTimers();
    setHasError(false);
    setIframeKey((key) => key + 1);
  };

  return { iframeKey, isLoading, hasError, progressBarRef, refresh, finish };
}
