'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar, prefetchDashboardHref } from '@/components/dashboard/Sidebar';
import { DashboardMobileNav } from '@/components/dashboard/DashboardMobileNav';
import { DashboardAuthProvider, useDashboardAuth } from '@/components/dashboard/DashboardAuthProvider';
import { prefetchDashboardView } from '@/components/dashboard/DashboardPage';

const PREWARM_VIEWS = [
  'personal-projects',
  'projects',
  'overview',
  'messages',
  'home',
  'experience',
  'education',
  'about',
  'stack',
  'resume',
  'settings',
  'analytics',
] as const;

function DashboardShell({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useDashboardAuth();
  const pathname = usePathname();

  // Start fetching the current route's page-data immediately on layout mount,
  // overlapping API latency with React child chunk loading instead of waiting sequentially.
  useEffect(() => {
    if (pathname) {
      prefetchDashboardHref(pathname);
    }
  }, [pathname]);

  // Gently prewarm all primary sidebar views in small background batches once authenticated
  // so clicking any sidebar tab opens in 0ms without showing a skeleton.
  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;

    const timer = window.setTimeout(async () => {
      for (let i = 0; i < PREWARM_VIEWS.length; i += 2) {
        if (cancelled) return;
        const batch = PREWARM_VIEWS.slice(i, i + 2);
        await Promise.all(batch.map((view) => prefetchDashboardView(view)));
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isAuthenticated]);

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-white md:h-screen md:flex-row md:overflow-hidden">
      <div className="hidden shrink-0 md:flex h-full">
        <Sidebar user={user} />
      </div>
      <DashboardMobileNav />
      <main className="min-w-0 flex-1 h-full overflow-y-auto p-4 sm:p-6 md:p-8 overscroll-y-contain no-scrollbar">
        {children}
      </main>
    </div>
  );
}

// This gates the UI only. Every private read and mutation is authorized again
// on the server, before the dashboard API invokes a loader or operation.
export function DashboardSessionGate({ children }: { children: ReactNode }) {
  return (
    <DashboardAuthProvider>
      <DashboardShell>{children}</DashboardShell>
    </DashboardAuthProvider>
  );
}
