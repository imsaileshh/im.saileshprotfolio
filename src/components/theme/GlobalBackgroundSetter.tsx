'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

// Module-level cache so repeated route navigations don't re-fetch.
// Populated on first mount; null means "not yet fetched".
let cachedThemeConfig: Record<string, string> | null | undefined = undefined;

function applyBackground(themeConfig: Record<string, string> | null | undefined, pathname: string) {
  const isLightTheme = document.documentElement.getAttribute('data-theme') === 'light';

  if (!themeConfig || isLightTheme) {
    // In light theme (or when no custom config exists), let globals.css light tokens stay consistent.
    document.documentElement.style.removeProperty('--bg');
    document.body.style.backgroundColor = '';
    return;
  }

  if (pathname.startsWith('/dashboard')) {
    document.documentElement.style.removeProperty('--bg');
    document.body.style.backgroundColor = '';
    return;
  }

  let targetBg = '';

  if (pathname === '/') {
    targetBg = themeConfig.homeBackground;
  } else if (pathname === '/works') {
    targetBg = themeConfig.worksBackground;
  } else if (pathname.startsWith('/works/')) {
    targetBg = themeConfig.workDetailBackground;
  } else if (pathname === '/personal-projects') {
    targetBg = themeConfig.personalProjectsBackground;
  } else if (pathname.startsWith('/personal-projects/')) {
    targetBg = themeConfig.personalProjectDetailBackground;
  } else if (pathname === '/case-studies') {
    targetBg = themeConfig.caseStudiesBackground;
  } else if (pathname.startsWith('/case-studies/')) {
    targetBg = themeConfig.caseStudyDetailBackground;
  } else if (pathname === '/about') {
    targetBg = themeConfig.aboutBackground;
  } else if (pathname === '/stack') {
    targetBg = themeConfig.stackBackground;
  } else if (pathname === '/experience') {
    targetBg = themeConfig.experienceBackground;
  } else if (pathname === '/hire-me') {
    targetBg = themeConfig.hireMeBackground;
  } else if (pathname === '/resume') {
    targetBg = themeConfig.resumeBackground;
  }

  if (targetBg) {
    document.documentElement.style.setProperty('--bg', targetBg);
    document.body.style.backgroundColor = targetBg;
  } else {
    document.documentElement.style.removeProperty('--bg');
    document.body.style.backgroundColor = '';
  }
}

/**
 * Applies per-route custom background colors from the DB themeConfig.
 * Self-fetches after mount so it never blocks the server render or delays LCP.
 * The CSS default in globals.css (--bg: #111214) is the correct fallback for
 * most users, so removing the server-side await introduces no visual regression.
 */
export function GlobalBackgroundSetter() {
  const pathname = usePathname();

  useEffect(() => {
    const syncForTheme = () => {
      if (cachedThemeConfig !== undefined) {
        applyBackground(cachedThemeConfig, pathname);
      }
    };

    const observer = new MutationObserver(syncForTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    // If already cached (including null = "no custom config"), apply immediately.
    if (cachedThemeConfig !== undefined) {
      applyBackground(cachedThemeConfig, pathname);
      return () => {
        observer.disconnect();
        document.documentElement.style.removeProperty('--bg');
        document.body.style.backgroundColor = '';
      };
    }

    // First mount: defer themeConfig fetch until idle so it never interferes with initial paint
    let cancelled = false;
    const fetchConfig = () => {
      fetch('/api/site-settings')
        .then((res) => res.json())
        .then((data) => {
          if (cancelled) return;
          cachedThemeConfig = data?.themeConfig ?? null;
          applyBackground(cachedThemeConfig, pathname);
        })
        .catch(() => {
          if (cancelled) return;
          cachedThemeConfig = null;
        });
    };

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const idleId = (window as unknown as { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(fetchConfig, { timeout: 3000 });
      return () => {
        cancelled = true;
        observer.disconnect();
        (window as unknown as { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(idleId);
        document.documentElement.style.removeProperty('--bg');
        document.body.style.backgroundColor = '';
      };
    } else {
      const timer = setTimeout(fetchConfig, 1500);
      return () => {
        cancelled = true;
        observer.disconnect();
        clearTimeout(timer);
        document.documentElement.style.removeProperty('--bg');
        document.body.style.backgroundColor = '';
      };
    }
  }, [pathname]);

  return null;
}
