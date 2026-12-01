import { notFound } from 'next/navigation';
import { prisma } from '@/lib/database/prisma';
import { DEFAULT_SESSION_TIMEOUT_MINUTES } from '@/lib/analytics/server';
import { getDashboardOverview, resolveDashboardDateRange, type DashboardRangeKey } from '@/lib/dashboard/overview';
import { detectReferralPlatform, extractReferrerHost } from '@/lib/analytics/attribution';

export const contactStatuses = ['New', 'Read', 'Replied', 'Archived'] as const;
export const messagePriorities = ['Low', 'Normal', 'High', 'Urgent'] as const;
export const conversionEventTypes = ['hire_click', 'resume_download', 'contact_submit'] as const;
export const projectInteractionEventTypes = ['project_live_click', 'github_click'] as const;

type SearchParams = Record<string, string | string[] | undefined>;

export function pickParam(params: SearchParams, key: string) {
  const value = params[key];
  const item = Array.isArray(value) ? value[0] : value;
  if (typeof item === 'string' && item.trim() === '') {
    return undefined;
  }
  return item;
}

export function dateFilter(from?: Date, to?: Date) {
  if (!from && !to) return undefined;
  return {
    ...(from ? { gte: from } : {}),
    ...(to ? { lte: to } : {}),
  };
}

export function parseDateRange(params: {
  range?: DashboardRangeKey;
  from?: Date;
  to?: Date;
}) {
  return resolveDashboardDateRange(params.range ?? 'last7', params.from, params.to);
}

export function formatShortId(value: string) {
  return value.slice(0, 8).toUpperCase();
}

function clampPage(page: number) {
  return Math.max(1, page);
}

function offset(page: number, limit: number) {
  return (clampPage(page) - 1) * limit;
}

export async function getDashboardMessages(query: {
  page: number;
  limit: number;
  search?: string;
  status?: string;
  priority?: string;
  from?: Date;
  to?: Date;
  sort: 'newest' | 'oldest';
}) {
  const createdAt = dateFilter(query.from, query.to);
  const where = {
    ...(query.status ? { status: query.status as 'New' | 'Read' | 'Replied' | 'Archived' } : {}),
    ...(query.priority ? { priority: query.priority as 'Low' | 'Normal' | 'High' | 'Urgent' } : {}),
    ...(createdAt ? { createdAt } : {}),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' as const } },
            { email: { contains: query.search, mode: 'insensitive' as const } },
            { subject: { contains: query.search, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  };

  const [total, messages, statusGroups] = await Promise.all([
    prisma.contactMessage.count({ where }),
    prisma.contactMessage.findMany({
      where,
      orderBy: { createdAt: query.sort === 'oldest' ? 'asc' : 'desc' },
      skip: offset(query.page, query.limit),
      take: query.limit,
    }),
    prisma.contactMessage.groupBy({
      by: ['status'],
      _count: { _all: true },
    }),
  ]);

  const statusCounts: Record<(typeof contactStatuses)[number], number> = {
    New: 0,
    Read: 0,
    Replied: 0,
    Archived: 0,
  };
  let grandTotal = 0;
  for (const group of statusGroups) {
    statusCounts[group.status] = group._count._all;
    grandTotal += group._count._all;
  }

  return {
    messages,
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      pageCount: Math.max(1, Math.ceil(total / query.limit)),
    },
    counts: {
      total: grandTotal,
      ...statusCounts,
    },
  };
}

export async function getMessageDetail(id: string) {
  const message = await prisma.contactMessage.findUnique({ where: { id } });
  if (!message) notFound();

  const [previous, next] = await Promise.all([
    prisma.contactMessage.findFirst({
      where: { createdAt: { lt: message.createdAt } },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    }),
    prisma.contactMessage.findFirst({
      where: { createdAt: { gt: message.createdAt } },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    }),
  ]);

  if (message.status === 'New') {
    const updated = await prisma.contactMessage.update({
      where: { id },
      data: { status: 'Read', isRead: true },
    });
    return { message: updated, previous, next };
  }

  return { message, previous, next };
}

export async function getDashboardVisitors(query: {
  page: number;
  limit: number;
  from?: Date;
  to?: Date;
  device?: string;
  browser?: string;
  os?: string;
  referrer?: string;
  kind?: 'new' | 'returning';
  hasConversion?: boolean;
  sort: 'lastSeenDesc' | 'firstSeenAsc';
}) {
  const firstSeen = dateFilter(query.from, query.to);
  const where = {
    ...(query.device ? { deviceType: query.device } : {}),
    ...(query.browser ? { browser: query.browser } : {}),
    ...(query.os ? { os: query.os } : {}),
    ...(query.referrer ? { referrer: { contains: query.referrer, mode: 'insensitive' as const } } : {}),
    ...(query.kind === 'new' && firstSeen ? { firstSeen } : {}),
    ...(query.hasConversion
      ? {
          events: {
            some: { eventType: { in: [...conversionEventTypes] } },
          },
        }
      : {}),
  };

  const hasWhereFilters = Object.keys(where).length > 0;

  const [filteredTotal, uniqueVisitors, newVisitors, visitors, totalSessions] = await Promise.all([
    hasWhereFilters ? prisma.visitor.count({ where }) : Promise.resolve(-1),
    prisma.visitor.count(),
    prisma.visitor.count({ where: firstSeen ? { firstSeen } : {} }),
    prisma.visitor.findMany({
      where,
      orderBy: query.sort === 'firstSeenAsc' ? { firstSeen: 'asc' } : { lastSeen: 'desc' },
      skip: offset(query.page, query.limit),
      take: query.limit,
      include: {
        _count: {
          select: {
            visitorSessions: true,
          },
        },
        visitorSessions: {
          orderBy: { lastSeenAt: 'desc' },
          take: 1,
          select: {
            entryPage: true,
            startedAt: true,
            lastSeenAt: true,
            platform: true,
            referralCode: true,
            referralName: true,
            referralSource: true,
            referrer: true,
            browser: true,
            deviceType: true,
            os: true,
          },
        },
      },
    }),
    prisma.visitorSession.count(),
  ]);

  const total = hasWhereFilters ? filteredTotal : uniqueVisitors;
  const visitorIds = visitors.map((v) => v.id);

  // Batch event counts by (visitorId, eventType) in 1 query instead of loading unbounded historical event rows
  const eventGroups = visitorIds.length
    ? await prisma.analyticsEvent.groupBy({
        by: ['visitorId', 'eventType'],
        where: { visitorId: { in: visitorIds } },
        _count: { _all: true },
      })
    : [];

  const visitorEventStats = new Map<
    string,
    { pages: number; interactions: number; conversions: number; resumeViewed: boolean; resumeDownloaded: boolean }
  >();

  for (const group of eventGroups) {
    const stat = visitorEventStats.get(group.visitorId) ?? {
      pages: 0,
      interactions: 0,
      conversions: 0,
      resumeViewed: false,
      resumeDownloaded: false,
    };
    const count = group._count._all;
    if (group.eventType === 'page_view') {
      stat.pages += count;
    } else {
      stat.interactions += count;
    }
    if (conversionEventTypes.includes(group.eventType as (typeof conversionEventTypes)[number])) {
      stat.conversions += count;
    }
    if (group.eventType === 'resume_view' && count > 0) {
      stat.resumeViewed = true;
    }
    if (group.eventType === 'resume_download' && count > 0) {
      stat.resumeDownloaded = true;
    }
    visitorEventStats.set(group.visitorId, stat);
  }

  const rows = visitors.map((visitor) => {
    const latestSession = visitor.visitorSessions[0];
    const sessions = visitor._count.visitorSessions;
    const stat = visitorEventStats.get(visitor.id);
    const pages = stat?.pages ?? 0;
    const interactions = stat?.interactions ?? 0;
    const conversions = stat?.conversions ?? 0;
    const resumeViewed = stat?.resumeViewed ?? false;
    const resumeDownloaded = stat?.resumeDownloaded ?? false;

    // STRICT PRIVACY: Visitor name is ONLY set from explicit referralName / utm_profile. Never inferred.
    const visitorName = latestSession?.referralName || visitor.referralName || 'Anonymous';

    // Normalized platform with fallback for legacy records
    const rawPlatform = latestSession?.platform || visitor.platform;
    const detectedLegacy = detectReferralPlatform(latestSession?.referrer || visitor.referrer);
    const platform = rawPlatform || (detectedLegacy !== 'Other' ? detectedLegacy : 'Unknown');

    // Source: e.g. "LinkedIn Profile" or "linkedin.com" or "Direct"
    const source =
      latestSession?.referralSource ||
      visitor.referralSource ||
      (visitor.referrer && visitor.referrer !== 'Direct' ? extractReferrerHost(visitor.referrer) : 'Direct');

    return {
      id: visitor.id,
      visitorHash: visitor.visitorHash,
      firstSeen: visitor.firstSeen,
      lastSeen: visitor.lastSeen,
      visitor: visitorName,
      platform,
      source,
      referrer: visitor.referrer,
      referralCode: latestSession?.referralCode || visitor.referralCode || null,
      referralName: latestSession?.referralName || visitor.referralName || null,
      referralSource: latestSession?.referralSource || visitor.referralSource || null,
      browser: latestSession?.browser || visitor.browser || 'Unknown',
      deviceType: latestSession?.deviceType || visitor.deviceType || 'Unknown',
      os: latestSession?.os || visitor.os || 'Unknown',
      country: visitor.country,
      city: visitor.city,
      sessions,
      pages,
      interactions,
      conversions,
      landingPage: latestSession?.entryPage ?? null,
      visitTime: latestSession?.lastSeenAt ?? visitor.lastSeen,
      sessionDurationSeconds: latestSession
        ? Math.max(0, Math.round((latestSession.lastSeenAt.getTime() - latestSession.startedAt.getTime()) / 1000))
        : 0,
      resumeViewed,
      resumeDownloaded,
    };
  });

  return {
    visitors: rows,
    summary: {
      uniqueVisitors,
      newVisitors,
      returningVisitors: Math.max(0, uniqueVisitors - newVisitors),
      totalSessions,
    },
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      pageCount: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getResumeAnalytics(rangeKey: DashboardRangeKey = 'last7', from?: Date, to?: Date) {
  const range = parseDateRange({ range: rangeKey, from, to });
  const events = await prisma.analyticsEvent.findMany({
    where: {
      eventType: { in: ['resume_view', 'resume_download'] },
      timestamp: { gte: range.from, lte: range.to },
    },
    orderBy: { timestamp: 'desc' },
    select: {
      id: true,
      visitorId: true,
      eventType: true,
      pagePath: true,
      timestamp: true,
      metadata: true,
    },
  });

  const buckets = new Map<string, { date: string; views: number; downloads: number }>();
  const cursor = new Date(range.from);
  cursor.setHours(0, 0, 0, 0);
  const end = new Date(range.to);
  end.setHours(0, 0, 0, 0);
  while (cursor <= end) {
    const date = cursor.toISOString().slice(0, 10);
    buckets.set(date, { date, views: 0, downloads: 0 });
    cursor.setDate(cursor.getDate() + 1);
  }

  for (const event of events) {
    const bucket = buckets.get(event.timestamp.toISOString().slice(0, 10));
    if (!bucket) continue;
    if (event.eventType === 'resume_view') bucket.views += 1;
    if (event.eventType === 'resume_download') bucket.downloads += 1;
  }

  const views = events.filter((event) => event.eventType === 'resume_view');
  const downloads = events.filter((event) => event.eventType === 'resume_download');
  const uniqueReaders = new Set(views.map((event) => event.visitorId)).size;

  return {
    range: { label: range.label, from: range.from, to: range.to },
    summary: {
      views: views.length,
      downloads: downloads.length,
      uniqueReaders,
      conversionRate: uniqueReaders ? (downloads.length / uniqueReaders) * 100 : 0,
    },
    daily: Array.from(buckets.values()),
    recentEvents: events.slice(0, 12),
  };
}

export async function getVisitorDetail(id: string) {
  const visitor = await prisma.visitor.findUnique({
    where: { id },
    include: {
      visitorSessions: { orderBy: { startedAt: 'desc' } },
      events: { orderBy: { timestamp: 'asc' } },
    },
  });

  if (!visitor) notFound();

  return {
    visitor,
    overview: {
      sessions: visitor.visitorSessions.length,
      pageViews: visitor.events.filter((event) => event.eventType === 'page_view').length,
      events: visitor.events.length,
      conversions: visitor.events.filter((event) => conversionEventTypes.includes(event.eventType as (typeof conversionEventTypes)[number])).length,
    },
  };
}

export async function getLiveVisitors() {
  const settings = await prisma.siteSettings.findUnique({ where: { id: 'singleton' } });
  const timeout = settings?.sessionTimeoutMinutes ?? DEFAULT_SESSION_TIMEOUT_MINUTES;
  const activeSince = new Date(Date.now() - timeout * 60 * 1000);
  const sessions = await prisma.visitorSession.findMany({
    where: { lastSeenAt: { gte: activeSince } },
    include: { visitor: true },
    orderBy: { lastSeenAt: 'desc' },
    take: 100,
  });

  return { activeSince, timeout, sessions };
}

export async function getDashboardAnalytics(rangeKey: DashboardRangeKey = 'last7', from?: Date, to?: Date) {
  const range = parseDateRange({ range: rangeKey, from, to });
  return getDashboardOverview(range);
}

export async function getVisitorAnalytics(rangeKey: DashboardRangeKey = 'last7', from?: Date, to?: Date) {
  const range = parseDateRange({ range: rangeKey, from, to });
  const [sessions, firstSeenVisitors] = await Promise.all([
    prisma.visitorSession.findMany({
      where: { startedAt: { gte: range.from, lte: range.to } },
      select: { visitorId: true, startedAt: true },
      orderBy: { startedAt: 'asc' },
    }),
    prisma.visitor.findMany({
      where: { firstSeen: { gte: range.from, lte: range.to } },
      select: { id: true, firstSeen: true },
    }),
  ]);

  const buckets = new Map<string, { date: string; visitors: Set<string>; sessions: number; newVisitors: number; returningVisitors: number }>();
  for (const session of sessions) {
    const key = session.startedAt.toISOString().slice(0, 10);
    const bucket = buckets.get(key) ?? { date: key, visitors: new Set(), sessions: 0, newVisitors: 0, returningVisitors: 0 };
    bucket.visitors.add(session.visitorId);
    bucket.sessions += 1;
    buckets.set(key, bucket);
  }

  for (const visitor of firstSeenVisitors) {
    const key = visitor.firstSeen.toISOString().slice(0, 10);
    const bucket = buckets.get(key) ?? { date: key, visitors: new Set(), sessions: 0, newVisitors: 0, returningVisitors: 0 };
    bucket.newVisitors += 1;
    bucket.visitors.add(visitor.id);
    buckets.set(key, bucket);
  }

  return Array.from(buckets.values()).map((bucket) => ({
    date: bucket.date,
    visitors: bucket.visitors.size,
    sessions: bucket.sessions,
    newVisitors: bucket.newVisitors,
    returningVisitors: Math.max(0, bucket.visitors.size - bucket.newVisitors),
  }));
}

export async function getPageAnalytics(query: {
  page: number;
  limit: number;
  search?: string;
  range?: DashboardRangeKey;
  from?: Date;
  to?: Date;
}) {
  const range = parseDateRange({ range: query.range, from: query.from, to: query.to });
  const window = { gte: range.from, lte: range.to };
  const rows = await prisma.analyticsEvent.groupBy({
    by: ['pagePath'],
    where: {
      eventType: 'page_view',
      timestamp: window,
      ...(query.search ? { pagePath: { contains: query.search, mode: 'insensitive' as const } } : {}),
    },
    _count: { _all: true },
    orderBy: { _count: { pagePath: 'desc' } },
    skip: offset(query.page, query.limit),
    take: query.limit,
  });

  const pagePaths = rows.map((r) => r.pagePath);
  const [visitorPagePairs, entryGroups, exitGroups] = pagePaths.length
    ? await Promise.all([
        prisma.analyticsEvent.groupBy({
          by: ['pagePath', 'visitorId'],
          where: { pagePath: { in: pagePaths }, eventType: 'page_view', timestamp: window },
        }),
        prisma.visitorSession.groupBy({
          by: ['entryPage'],
          where: { entryPage: { in: pagePaths }, startedAt: window },
          _count: { _all: true },
        }),
        prisma.visitorSession.groupBy({
          by: ['exitPage'],
          where: { exitPage: { in: pagePaths }, startedAt: window },
          _count: { _all: true },
        }),
      ])
    : [[], [], []];

  const uniqueByPath = new Map<string, number>();
  for (const pair of visitorPagePairs) {
    uniqueByPath.set(pair.pagePath, (uniqueByPath.get(pair.pagePath) ?? 0) + 1);
  }
  const entryByPath = new Map<string, number>(entryGroups.map((g) => [g.entryPage, g._count._all]));
  const exitByPath = new Map<string, number>(
    exitGroups.filter((g): g is typeof g & { exitPage: string } => g.exitPage !== null).map((g) => [g.exitPage, g._count._all]),
  );

  const pages = rows.map((row) => ({
    route: row.pagePath,
    pageViews: row._count._all,
    uniqueVisitors: uniqueByPath.get(row.pagePath) ?? 0,
    entries: entryByPath.get(row.pagePath) ?? 0,
    exits: exitByPath.get(row.pagePath) ?? 0,
  }));

  return { pages, range };
}

export async function getDeviceAnalytics(rangeKey: DashboardRangeKey = 'last7', from?: Date, to?: Date) {
  const range = parseDateRange({ range: rangeKey, from, to });
  return prisma.visitorSession.groupBy({
    by: ['deviceType', 'browser', 'os'],
    where: { startedAt: { gte: range.from, lte: range.to } },
    _count: { _all: true },
    orderBy: { _count: { deviceType: 'desc' } },
  });
}

export async function getReferrerAnalytics(rangeKey: DashboardRangeKey = 'last7', from?: Date, to?: Date) {
  const range = parseDateRange({ range: rangeKey, from, to });
  const window = { gte: range.from, lte: range.to };

  // Batch into 2 queries instead of 1 + 2*N N+1 queries per referrer
  const [rows, conversionEvents] = await Promise.all([
    prisma.visitorSession.groupBy({
      by: ['referrer'],
      where: { startedAt: window },
      _count: { _all: true },
      orderBy: { _count: { referrer: 'desc' } },
    }),
    prisma.analyticsEvent.findMany({
      where: {
        timestamp: window,
        eventType: { in: [...conversionEventTypes] },
        sessionId: { not: null },
        session: { startedAt: window },
      },
      select: {
        session: {
          select: { referrer: true },
        },
      },
    }),
  ]);

  const conversionsByReferrer = new Map<string, number>();
  for (const event of conversionEvents) {
    const key = event.session?.referrer ?? '__NULL__';
    conversionsByReferrer.set(key, (conversionsByReferrer.get(key) ?? 0) + 1);
  }

  return rows.map((row) => {
    const key = row.referrer ?? '__NULL__';
    const conversions = conversionsByReferrer.get(key) ?? 0;
    return {
      referrer: row.referrer ?? 'Direct',
      sessions: row._count._all,
      conversions,
      conversionRate: row._count._all === 0 ? 0 : (conversions / row._count._all) * 100,
    };
  });
}

export async function getConversionAnalytics(rangeKey: DashboardRangeKey = 'last7', from?: Date, to?: Date) {
  const range = parseDateRange({ range: rangeKey, from, to });
  const window = { gte: range.from, lte: range.to };
  const [visitors, eventGroups] = await Promise.all([
    prisma.analyticsEvent.groupBy({ by: ['visitorId'], where: { timestamp: window } }),
    prisma.analyticsEvent.groupBy({
      by: ['eventType'],
      where: {
        timestamp: window,
        eventType: {
          in: ['project_view', ...projectInteractionEventTypes, ...conversionEventTypes],
        },
      },
      _count: { _all: true },
    }),
  ]);

  const countMap = new Map<string, number>(eventGroups.map((g) => [g.eventType, g._count._all]));
  const projectViews = countMap.get('project_view') ?? 0;
  const projectInteractions = projectInteractionEventTypes.reduce((sum, t) => sum + (countMap.get(t) ?? 0), 0);
  const hireClicks = countMap.get('hire_click') ?? 0;
  const cvDownloads = countMap.get('resume_download') ?? 0;
  const contactSubmissions = countMap.get('contact_submit') ?? 0;

  const steps = [
    { label: 'Visitors', count: visitors.length },
    { label: 'Project View', count: projectViews },
    { label: 'Project Interaction', count: projectInteractions },
    { label: 'Hire Me Click', count: hireClicks },
    { label: 'CV Download or Contact Submit', count: cvDownloads + contactSubmissions },
  ];

  return steps.map((step, index) => {
    const previous = index === 0 ? step.count : steps[index - 1].count;
    return {
      ...step,
      previousStepRate: previous === 0 ? 0 : (step.count / previous) * 100,
      overallRate: steps[0].count === 0 ? 0 : (step.count / steps[0].count) * 100,
    };
  });
}

export async function getScrollDepthAnalytics(rangeKey: DashboardRangeKey = 'last7', from?: Date, to?: Date) {
  const range = parseDateRange({ range: rangeKey, from, to });
  const window = { gte: range.from, lte: range.to };
  const [sessions, scrollEvents] = await Promise.all([
    prisma.analyticsEvent.groupBy({
      by: ['sessionId'],
      where: { timestamp: window, sessionId: { not: null } },
    }),
    prisma.analyticsEvent.findMany({
      where: {
        eventType: 'scroll_depth',
        timestamp: window,
        sessionId: { not: null },
      },
      select: { sessionId: true, metadata: true },
    }),
  ]);

  const totalSessions = sessions.length;
  const maxDepthBySession = new Map<string, number>();
  for (const event of scrollEvents) {
    if (!event.sessionId) continue;
    const meta = event.metadata as Record<string, unknown> | null;
    const depth = typeof meta?.scrollDepth === 'number' ? meta.scrollDepth : Number(meta?.scrollDepth ?? 0);
    if (!Number.isFinite(depth)) continue;
    const prev = maxDepthBySession.get(event.sessionId) ?? 0;
    if (depth > prev) maxDepthBySession.set(event.sessionId, depth);
  }

  return [25, 50, 75, 90, 100].map((milestone) => {
    let reachedCount = 0;
    for (const maxDepth of maxDepthBySession.values()) {
      if (maxDepth >= milestone) reachedCount += 1;
    }
    return {
      milestone,
      sessions: reachedCount,
      percentage: totalSessions === 0 ? 0 : (reachedCount / totalSessions) * 100,
    };
  });
}

export async function getJourneys(query: {
  range?: DashboardRangeKey;
  from?: Date;
  to?: Date;
  device?: string;
  eventType?: string;
  converted?: boolean;
}) {
  const range = parseDateRange({ range: query.range, from: query.from, to: query.to });
  const sessions = await prisma.visitorSession.findMany({
    where: {
      startedAt: { gte: range.from, lte: range.to },
      ...(query.device ? { deviceType: query.device } : {}),
      ...(query.converted !== undefined
        ? {
            events: query.converted
              ? { some: { eventType: { in: [...conversionEventTypes] } } }
              : { none: { eventType: { in: [...conversionEventTypes] } } },
          }
        : {}),
    },
    include: {
      events: {
        where: query.eventType ? { eventType: query.eventType } : {},
        orderBy: { timestamp: 'asc' },
      },
      visitor: true,
    },
    orderBy: { startedAt: 'desc' },
    take: 50,
  });

  return sessions.map((session) => ({
    ...session,
    durationSeconds: Math.max(0, Math.round((session.lastSeenAt.getTime() - session.startedAt.getTime()) / 1000)),
    conversionEvent: session.events.find((event) => conversionEventTypes.includes(event.eventType as (typeof conversionEventTypes)[number]))?.eventType ?? null,
    dropOffPoint: session.exitPage ?? session.events.at(-1)?.pagePath ?? session.entryPage,
  }));
}
