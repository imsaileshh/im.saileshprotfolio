import { prisma } from '@/lib/database/prisma';
import { DEFAULT_SESSION_TIMEOUT_MINUTES } from '@/lib/analytics/server';

export type DashboardRangeKey = 'today' | 'yesterday' | 'last7' | 'last30' | 'last90' | 'custom';

export type DashboardDateRange = {
  label: string;
  from: Date;
  to: Date;
  previousFrom: Date;
  previousTo: Date;
};

type CountComparison = {
  value: number;
  previousValue: number;
  percentChange: number | null;
};

export type TrendPoint = {
  date: string;
  visitors: number;
  pageViews: number;
  conversions: number;
  cvDownloads: number;
};

const conversionEventTypes = ['hire_click', 'resume_download', 'contact_submit'] as const;

export function resolveDashboardDateRange(
  range: DashboardRangeKey = 'last7',
  customFrom?: Date,
  customTo?: Date,
  now = new Date(),
): DashboardDateRange {
  const end = new Date(now);
  const start = new Date(now);
  let label = 'Last 7 Days';

  if (range === 'today') {
    label = 'Today';
    start.setHours(0, 0, 0, 0);
  } else if (range === 'yesterday') {
    label = 'Yesterday';
    start.setDate(start.getDate() - 1);
    start.setHours(0, 0, 0, 0);
    end.setDate(end.getDate() - 1);
    end.setHours(23, 59, 59, 999);
  } else if (range === 'last30') {
    label = 'Last 30 Days';
    start.setDate(start.getDate() - 29);
    start.setHours(0, 0, 0, 0);
  } else if (range === 'last90') {
    label = 'Last 90 Days';
    start.setDate(start.getDate() - 89);
    start.setHours(0, 0, 0, 0);
  } else if (range === 'custom' && customFrom && customTo) {
    label = 'Custom Range';
    start.setTime(customFrom.getTime());
    end.setTime(customTo.getTime());
  } else {
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
  }

  const duration = Math.max(1, end.getTime() - start.getTime());
  const previousTo = new Date(start.getTime() - 1);
  const previousFrom = new Date(previousTo.getTime() - duration);

  return { label, from: start, to: end, previousFrom, previousTo };
}

function compareCounts(value: number, previousValue: number): CountComparison {
  return {
    value,
    previousValue,
    percentChange: previousValue === 0 ? null : ((value - previousValue) / previousValue) * 100,
  };
}

function dateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function createTrendBuckets(from: Date, to: Date) {
  const buckets = new Map<string, TrendPoint>();
  const cursor = new Date(from);
  cursor.setHours(0, 0, 0, 0);
  const limit = new Date(to);
  limit.setHours(0, 0, 0, 0);

  while (cursor <= limit) {
    buckets.set(dateKey(cursor), {
      date: dateKey(cursor),
      visitors: 0,
      pageViews: 0,
      conversions: 0,
      cvDownloads: 0,
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  return buckets;
}

/**
 * Lightweight 1-query helper for the Dashboard Overview home screen,
 * which renders only the 7-day trend bars alongside the dedicated cards.
 */
export async function getDashboardOverviewTrends(range: DashboardDateRange): Promise<{ trends: TrendPoint[] }> {
  const events = await prisma.analyticsEvent.findMany({
    where: { timestamp: { gte: range.from, lte: range.to } },
    select: { visitorId: true, eventType: true, timestamp: true },
    orderBy: { timestamp: 'asc' },
  });

  const trendBuckets = createTrendBuckets(range.from, range.to);
  const visitorsPerDay = new Map<string, Set<string>>();

  for (const event of events) {
    const key = dateKey(event.timestamp);
    const bucket = trendBuckets.get(key);
    if (!bucket) continue;

    if (event.eventType === 'page_view') bucket.pageViews += 1;
    if (event.eventType === 'resume_download') bucket.cvDownloads += 1;
    if (conversionEventTypes.includes(event.eventType as (typeof conversionEventTypes)[number])) {
      bucket.conversions += 1;
    }

    let daySet = visitorsPerDay.get(key);
    if (!daySet) {
      daySet = new Set<string>();
      visitorsPerDay.set(key, daySet);
    }
    daySet.add(event.visitorId);
  }

  for (const [key, daySet] of visitorsPerDay.entries()) {
    const bucket = trendBuckets.get(key);
    if (bucket) bucket.visitors = daySet.size;
  }

  return { trends: Array.from(trendBuckets.values()) };
}

export async function getDashboardOverview(range: DashboardDateRange) {
  const currentWindow = { gte: range.from, lte: range.to };
  const previousWindow = { gte: range.previousFrom, lte: range.previousTo };
  const upperActiveCutoff = new Date(Date.now() - 60 * 60 * 1000);

  const [
    settings,
    events,
    previousUniqueVisitors,
    previousEventGroups,
    currentSessions,
    previousSessions,
    newVisitors,
    contactMessages,
    previousContactMessages,
    recentActiveSessions,
    topPages,
    topProjects,
    topReferrers,
    deviceBreakdown,
    recentMessages,
    recentNotifications,
    recentActivity,
  ] = await Promise.all([
    prisma.siteSettings.findUnique({
      where: { id: 'singleton' },
      select: { sessionTimeoutMinutes: true },
    }),
    prisma.analyticsEvent.findMany({
      where: { timestamp: currentWindow },
      select: { visitorId: true, eventType: true, timestamp: true },
      orderBy: { timestamp: 'asc' },
    }),
    prisma.analyticsEvent.groupBy({
      by: ['visitorId'],
      where: { timestamp: previousWindow },
    }),
    prisma.analyticsEvent.groupBy({
      by: ['eventType'],
      where: {
        timestamp: previousWindow,
        eventType: { in: ['page_view', 'resume_download', 'hire_click', 'project_view'] },
      },
      _count: { _all: true },
    }),
    prisma.visitorSession.count({ where: { startedAt: currentWindow } }),
    prisma.visitorSession.count({ where: { startedAt: previousWindow } }),
    prisma.visitor.count({ where: { firstSeen: currentWindow } }),
    prisma.contactMessage.count({ where: { createdAt: currentWindow } }),
    prisma.contactMessage.count({ where: { createdAt: previousWindow } }),
    prisma.visitorSession.findMany({
      where: { lastSeenAt: { gte: upperActiveCutoff } },
      select: { lastSeenAt: true },
    }),
    prisma.analyticsEvent.groupBy({
      by: ['pagePath'],
      where: { eventType: 'page_view', timestamp: currentWindow },
      _count: { pagePath: true },
      orderBy: { _count: { pagePath: 'desc' } },
      take: 8,
    }),
    prisma.analyticsEvent.groupBy({
      by: ['projectId'],
      where: { eventType: 'project_view', timestamp: currentWindow, projectId: { not: null } },
      _count: { projectId: true },
      orderBy: { _count: { projectId: 'desc' } },
      take: 8,
    }),
    prisma.visitorSession.groupBy({
      by: ['referrer'],
      where: { startedAt: currentWindow },
      _count: { referrer: true },
      orderBy: { _count: { referrer: 'desc' } },
      take: 8,
    }),
    prisma.visitorSession.groupBy({
      by: ['deviceType'],
      where: { startedAt: currentWindow },
      _count: { deviceType: true },
      orderBy: { _count: { deviceType: 'desc' } },
    }),
    prisma.contactMessage.findMany({
      where: { createdAt: currentWindow },
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: { id: true, name: true, subject: true, status: true, createdAt: true },
    }),
    prisma.notification.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: { id: true, type: true, title: true, readAt: true, createdAt: true },
    }),
    prisma.activityLog.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: { id: true, action: true, entityType: true, entityId: true, createdAt: true },
    }),
  ]);

  const activeCutoff = new Date(
    Date.now() - (settings?.sessionTimeoutMinutes ?? DEFAULT_SESSION_TIMEOUT_MINUTES) * 60 * 1000,
  );
  const activeSessions = recentActiveSessions.filter((s) => s.lastSeenAt >= activeCutoff).length;

  const prevCountsMap = new Map<string, number>();
  for (const group of previousEventGroups) {
    prevCountsMap.set(group.eventType, group._count._all);
  }
  const previousPageViews = prevCountsMap.get('page_view') ?? 0;
  const previousCvDownloads = prevCountsMap.get('resume_download') ?? 0;
  const previousHireClicks = prevCountsMap.get('hire_click') ?? 0;
  const previousProjectViews = prevCountsMap.get('project_view') ?? 0;

  const trendBuckets = createTrendBuckets(range.from, range.to);
  const visitorsPerDay = new Map<string, Set<string>>();
  const uniqueVisitorSet = new Set<string>();

  let currentPageViews = 0;
  let currentCvDownloads = 0;
  let hireClicks = 0;
  let projectViews = 0;

  for (const event of events) {
    uniqueVisitorSet.add(event.visitorId);
    if (event.eventType === 'page_view') currentPageViews += 1;
    if (event.eventType === 'resume_download') currentCvDownloads += 1;
    if (event.eventType === 'hire_click') hireClicks += 1;
    if (event.eventType === 'project_view') projectViews += 1;

    const key = dateKey(event.timestamp);
    const bucket = trendBuckets.get(key);
    if (!bucket) continue;

    if (event.eventType === 'page_view') bucket.pageViews += 1;
    if (event.eventType === 'resume_download') bucket.cvDownloads += 1;
    if (conversionEventTypes.includes(event.eventType as (typeof conversionEventTypes)[number])) {
      bucket.conversions += 1;
    }

    let daySet = visitorsPerDay.get(key);
    if (!daySet) {
      daySet = new Set<string>();
      visitorsPerDay.set(key, daySet);
    }
    daySet.add(event.visitorId);
  }

  for (const [key, daySet] of visitorsPerDay.entries()) {
    const bucket = trendBuckets.get(key);
    if (bucket) bucket.visitors = daySet.size;
  }

  const uniqueVisitors = uniqueVisitorSet.size;
  const returningVisitors = Math.max(0, uniqueVisitors - newVisitors);
  const conversions = currentCvDownloads + contactMessages + hireClicks;

  return {
    range: {
      label: range.label,
      from: range.from.toISOString(),
      to: range.to.toISOString(),
      previousFrom: range.previousFrom.toISOString(),
      previousTo: range.previousTo.toISOString(),
    },
    kpis: {
      uniqueVisitors: compareCounts(uniqueVisitors, previousUniqueVisitors.length),
      pageViews: compareCounts(currentPageViews, previousPageViews),
      sessions: compareCounts(currentSessions, previousSessions),
      newVisitors: compareCounts(newVisitors, 0),
      returningVisitors: compareCounts(returningVisitors, 0),
      cvDownloads: compareCounts(currentCvDownloads, previousCvDownloads),
      contactMessages: compareCounts(contactMessages, previousContactMessages),
      hireClicks: compareCounts(hireClicks, previousHireClicks),
      projectViews: compareCounts(projectViews, previousProjectViews),
      activeSessions: compareCounts(activeSessions, 0),
      conversionRate: compareCounts(uniqueVisitors === 0 ? 0 : (conversions / uniqueVisitors) * 100, 0),
    },
    trends: Array.from(trendBuckets.values()),
    topPages: topPages.map((item) => ({ pagePath: item.pagePath, views: item._count.pagePath })),
    topProjects: topProjects.map((item) => ({ projectId: item.projectId, views: item._count.projectId })),
    topReferrers: topReferrers.map((item) => ({ referrer: item.referrer ?? 'Direct', sessions: item._count.referrer })),
    deviceBreakdown: deviceBreakdown.map((item) => ({ deviceType: item.deviceType ?? 'Unknown', sessions: item._count.deviceType })),
    recentMessages,
    recentNotifications,
    recentActivity,
  };
}
