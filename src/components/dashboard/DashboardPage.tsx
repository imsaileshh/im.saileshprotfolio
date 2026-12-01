'use client';

import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { decodeDashboardData, type DashboardPayload } from '@/lib/dashboard/transport';
import { DashboardSkeleton } from '@/components/dashboard/DashboardSkeleton';

const FRESH_TTL_MS = 45_000;
const STORAGE_PREFIX = 'sailesh_dash_v1:';
const MAX_STORAGE_CHARS = 450_000;

type CacheEntry = {
  data: unknown;
  updatedAt: number;
};

const pageDataCache = new Map<string, CacheEntry>();
const inflightRequests = new Map<string, Promise<{ status: number; data?: unknown }>>();

function buildCacheKey(view: string, id = '', search = '') {
  return `${view}:${id}:${search}`;
}

function buildPageDataUrl(view: string, id = '', search = '') {
  const query = new URLSearchParams(search);
  query.set('_view', view);
  if (id) query.set('_id', id);
  return `/api/dashboard/page-data?${query}`;
}

function readPersistedCache(cacheKey: string): CacheEntry | undefined {
  const inMemory = pageDataCache.get(cacheKey);
  if (inMemory) return inMemory;

  if (typeof globalThis.sessionStorage === 'undefined') return undefined;
  try {
    const raw = globalThis.sessionStorage.getItem(`${STORAGE_PREFIX}${cacheKey}`);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as { encoded?: DashboardPayload; updatedAt?: number };
    if (
      !parsed ||
      typeof parsed.updatedAt !== 'number' ||
      !parsed.encoded ||
      !Array.isArray(parsed.encoded.dates)
    ) {
      return undefined;
    }
    const decoded = decodeDashboardData<unknown>(parsed.encoded);
    const entry: CacheEntry = { data: decoded, updatedAt: parsed.updatedAt };
    pageDataCache.set(cacheKey, entry);
    return entry;
  } catch {
    return undefined;
  }
}

function writePersistedCache(cacheKey: string, serializedEntry: string | null, decodedData: unknown, updatedAt: number) {
  pageDataCache.set(cacheKey, { data: decodedData, updatedAt });

  if (!serializedEntry || typeof globalThis.sessionStorage === 'undefined') return;
  try {
    if (serializedEntry.length <= MAX_STORAGE_CHARS) {
      globalThis.sessionStorage.setItem(`${STORAGE_PREFIX}${cacheKey}`, serializedEntry);
    }
  } catch {
    // Ignore sessionStorage quota errors
  }
}

export function clearDashboardViewCache() {
  pageDataCache.clear();
  if (typeof globalThis.sessionStorage === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < globalThis.sessionStorage.length; i += 1) {
      const k = globalThis.sessionStorage.key(i);
      if (k && k.startsWith(STORAGE_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      globalThis.sessionStorage.removeItem(k);
    }
  } catch {
    // Ignore storage access errors
  }
}

function delay(ms: number) {
  if (typeof globalThis.setTimeout !== 'function') return Promise.resolve();
  return new Promise<void>((resolve) => {
    globalThis.setTimeout(resolve, ms);
  });
}

async function fetchViewData(view: string, id = '', search = ''): Promise<{ status: number; data?: unknown }> {
  const cacheKey = buildCacheKey(view, id, search);
  const existing = inflightRequests.get(cacheKey);
  if (existing) return existing;

  const url = buildPageDataUrl(view, id, search);

  const requestPromise = (async () => {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const response = await fetch(url, { cache: 'no-store' });
        if (response.status === 401 || response.status === 404) {
          return { status: response.status };
        }
        if (!response.ok) {
          if (attempt === 0 && response.status >= 500) {
            await delay(400);
            continue;
          }
          throw new Error('Unable to load this page. Please try again.');
        }

        const encoded = (await response.json()) as DashboardPayload;
        const updatedAt = Date.now();
        let serializedEntry: string | null = null;
        try {
          serializedEntry = JSON.stringify({ encoded, updatedAt });
        } catch {
          serializedEntry = null;
        }
        const decoded = decodeDashboardData<unknown>(encoded);
        writePersistedCache(cacheKey, serializedEntry, decoded, updatedAt);
        return { status: 200, data: decoded };
      } catch (err) {
        lastError = err instanceof Error ? err : new Error('Unable to load this page. Please try again.');
        if (attempt === 0) {
          await delay(400);
          continue;
        }
      }
    }

    throw lastError ?? new Error('Unable to load this page. Please try again.');
  })().finally(() => {
    inflightRequests.delete(cacheKey);
  });

  inflightRequests.set(cacheKey, requestPromise);
  return requestPromise;
}

/**
 * Warm the client cache for a dashboard view so tab clicks and route mounts render in 0ms.
 */
export async function prefetchDashboardView(view: string, id = '', search = '') {
  const cacheKey = buildCacheKey(view, id, search);
  const cached = readPersistedCache(cacheKey);
  if (cached && Date.now() - cached.updatedAt < FRESH_TTL_MS) {
    return;
  }
  await fetchViewData(view, id, search).catch(() => {
    // Silent background prefetch
  });
}

export function DashboardPage<T extends object>({
  view,
  component: View,
  children,
}: {
  view: string;
  component: ComponentType<T>;
  children?: ReactNode;
}) {
  const params = useParams<{ id?: string }>();
  const search = useSearchParams().toString();
  const router = useRouter();
  const [revision, setRevision] = useState(0);

  const paramId = params.id ?? '';
  const cacheKey = buildCacheKey(view, paramId, search);
  const key = `${cacheKey}:${revision}`;

  const [state, setState] = useState<{ key: string; data?: T; error?: string }>(() => {
    const cached = readPersistedCache(cacheKey);
    if (cached) {
      return { key, data: cached.data as T };
    }
    return { key: '' };
  });

  useEffect(() => {
    const refresh = () => {
      clearDashboardViewCache();
      setRevision((value) => value + 1);
    };
    window.addEventListener('dashboard:refresh', refresh);
    return () => {
      window.removeEventListener('dashboard:refresh', refresh);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const cached = readPersistedCache(cacheKey);
    const isFresh = Boolean(cached && revision === 0 && Date.now() - cached.updatedAt < FRESH_TTL_MS);

    if (cached) {
      setState({ key, data: cached.data as T });
      if (isFresh) {
        return () => {
          active = false;
        };
      }
    }

    fetchViewData(view, paramId, search)
      .then((result) => {
        if (!active) return;
        if (result.status === 401) {
          router.replace('/dashboard/login');
          return;
        }
        if (result.status === 404) {
          setState({ key, error: 'This item could not be found.' });
          return;
        }
        setState({ key, data: result.data as T });
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (cached) return;
        const message = error instanceof Error ? error.message : 'Unable to load this page. Please try again.';
        setState({ key, error: message });
      });

    return () => {
      active = false;
    };
  }, [key, cacheKey, view, paramId, search, revision, router]);

  const activeData =
    state.key === key
      ? state.data
      : (readPersistedCache(cacheKey)?.data as T | undefined);

  if (state.key === key && state.error) {
    return (
      <div
        role="alert"
        className="p-6 rounded-2xl bg-red-500/10 border border-red-500/20 text-white space-y-4 max-w-lg mx-auto mt-12 text-center"
      >
        <p className="text-sm text-red-200">{state.error}</p>
        <button
          className="rounded-lg bg-[#4F8CFF] px-4 py-2 text-sm font-medium text-white hover:bg-[#3b72e0] transition-colors cursor-pointer"
          onClick={() => {
            pageDataCache.delete(cacheKey);
            setRevision((value) => value + 1);
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  if (!activeData) return <DashboardSkeleton />;
  return <View {...activeData}>{children}</View>;
}
