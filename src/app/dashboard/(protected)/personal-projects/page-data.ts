import 'server-only';
import { prisma } from '@/lib/database/prisma';
import { PERSONAL_PROJECT_WHERE_CLAUSE } from '@/lib/constants/project-types';

const DEFAULT_PERSONAL_CATEGORIES = [
  'All',
  'Case Studies',
  'Web Development',
  'Tools',
  'Experiments',
  'UI/UX',
];

export async function loadPage({
  searchParams,
}: {
  searchParams?: Promise<{ saved?: string }>;
}) {
  const resolvedParams = (await searchParams) ?? {};
  const saved = resolvedParams.saved;

  // Single parallel wave: 2 queries total instead of sequential nested category scans
  const [projects, settings] = await Promise.all([
    prisma.project.findMany({
      where: {
        ...PERSONAL_PROJECT_WHERE_CLAUSE,
        archived: false,
      },
      include: { images: { orderBy: { order: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.siteSettings.findUnique({
      where: { id: 'singleton' },
      select: { homepageConfig: true },
    }).catch(() => null),
  ]);

  const hpConfig = (settings?.homepageConfig as Record<string, unknown>) || {};
  const personalPage = (hpConfig.personalProjectsPage as Record<string, unknown>) || {};
  const assignedCategories = Array.from(
    new Set(projects.map((p) => p.category?.trim()).filter((c): c is string => Boolean(c))),
  );

  const rawCategories =
    Array.isArray(personalPage.categories) && personalPage.categories.length > 0
      ? (personalPage.categories as string[])
      : assignedCategories.length > 0
      ? assignedCategories
      : DEFAULT_PERSONAL_CATEGORIES;

  const normalized = Array.from(new Set(rawCategories.map((c) => c.trim()).filter(Boolean)));
  const withoutAll = normalized.filter((c) => c.toLowerCase() !== 'all');
  const categoriesConfig = {
    showCategoryBar: personalPage.showCategoryBar !== false,
    categories: ['All', ...withoutAll],
  };

  const total = projects.length;
  const published = projects.filter((p) => p.published).length;
  const drafts = projects.filter((p) => !p.published).length;
  const featured = projects.filter((p) => p.featured).length;
  return { saved, projects, categoriesConfig, total, published, drafts, featured };
}
