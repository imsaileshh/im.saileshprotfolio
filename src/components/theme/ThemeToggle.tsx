'use client';

import { useTheme } from 'next-themes';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { playNavigationClick } from '@/components/navigation/playNavigationClick';

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => {
    finished: Promise<void>;
  };
};

function spawnPrintScanline() {
  const line = document.createElement('div');
  line.className = 'theme-print-scanline';
  line.setAttribute('aria-hidden', 'true');
  document.body.appendChild(line);
  window.setTimeout(() => {
    line.remove();
  }, 660);
}

export function ThemeToggle() {
  const [mounted, setMounted] = useState(false);
  const isAnimatingRef = useRef(false);
  const { resolvedTheme, setTheme } = useTheme();

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="w-8 h-8 rounded-full border border-border-subtle bg-[var(--card)]/80 dark:bg-transparent" />
    );
  }

  const isDark = resolvedTheme !== 'light';

  const handleToggle = () => {
    if (isAnimatingRef.current) return;

    const nextTheme = isDark ? 'light' : 'dark';
    playNavigationClick();

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const doc = document as ViewTransitionDocument;

    if (prefersReducedMotion || typeof doc.startViewTransition !== 'function') {
      if (!prefersReducedMotion) {
        spawnPrintScanline();
      }
      setTheme(nextTheme);
      return;
    }

    isAnimatingRef.current = true;
    const root = document.documentElement;
    root.setAttribute('data-theme-printing', 'true');
    spawnPrintScanline();

    try {
      const transition = doc.startViewTransition(() => {
        flushSync(() => {
          setTheme(nextTheme);
        });
        root.setAttribute('data-theme', nextTheme);
        root.style.colorScheme = nextTheme;
      });

      transition.finished.finally(() => {
        root.removeAttribute('data-theme-printing');
        isAnimatingRef.current = false;
      });
    } catch {
      root.removeAttribute('data-theme-printing');
      isAnimatingRef.current = false;
      setTheme(nextTheme);
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      className="flex items-center justify-center w-8 h-8 rounded-full border border-border-subtle bg-[var(--card)]/85 dark:bg-transparent hover:bg-[var(--card)] dark:hover:bg-border-subtle/30 active:scale-92 shadow-2xs dark:shadow-none backdrop-blur-sm transition-all duration-150 text-muted hover:text-foreground cursor-pointer overflow-hidden"
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={isDark ? 'moon' : 'sun'}
          initial={{ y: -12, opacity: 0, rotate: -45 }}
          animate={{ y: 0, opacity: 1, rotate: 0 }}
          exit={{ y: 12, opacity: 0, rotate: 45 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="inline-flex items-center justify-center"
        >
          {isDark ? <Moon size={15} /> : <Sun size={15} />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
