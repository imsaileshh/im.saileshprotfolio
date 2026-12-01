import 'server-only';
import type { DashboardPageInput } from '@/lib/dashboard/page-input';
import { prisma } from '@/lib/database/prisma';

const DEFAULT_WORKS_CATEGORIES = ['All', 'Web Development', 'E-commerce', 'UI/UX'];
const DEFAULT_PERSONAL_CATEGORIES = ['All', 'Case Studies', 'Web Development', 'Tools', 'Experiments', 'UI/UX'];

function normalizeWithAll(list: string[]) {
  const unique = Array.from(new Set(list.map((c) => c.trim()).filter(Boolean)));
  return ['All', ...unique.filter((c) => c.toLowerCase() !== 'all')];
}

export async function loadPage(_props: DashboardPageInput) {
  // Single parallel wave instead of 7 queries across 3 sequential waves
  const [dbSettings, taxonomies, projectCategoryRows] = await Promise.all([
    prisma.siteSettings.findUnique({ where: { id: 'singleton' } }),
    prisma.projectTaxonomy.findMany({
      where: { type: 'category' },
      orderBy: { name: 'asc' },
    }).catch(() => []),
    prisma.project.findMany({
      where: { category: { not: null } },
      select: { category: true, projectType: true },
    }),
  ]);

  const hpConfig = (dbSettings?.homepageConfig as Record<string, unknown>) || {};
  const worksPage = (hpConfig.worksPage as Record<string, unknown>) || {};
  const personalPage = (hpConfig.personalProjectsPage as Record<string, unknown>) || {};

  const assignedWorksCats = projectCategoryRows
    .map((p) => p.category?.trim())
    .filter((c): c is string => Boolean(c));

  const assignedPersonalCats = projectCategoryRows
    .filter((p) => (p.projectType || '').toLowerCase() === 'personal project')
    .map((p) => p.category?.trim())
    .filter((c): c is string => Boolean(c));

  const worksCategories =
    Array.isArray(worksPage.categories) && worksPage.categories.length > 0
      ? (worksPage.categories as string[])
      : taxonomies.length > 0
      ? taxonomies.map((t) => t.name)
      : assignedWorksCats.length > 0
      ? assignedWorksCats
      : DEFAULT_WORKS_CATEGORIES;

  const personalCategories =
    Array.isArray(personalPage.categories) && personalPage.categories.length > 0
      ? (personalPage.categories as string[])
      : assignedPersonalCats.length > 0
      ? assignedPersonalCats
      : DEFAULT_PERSONAL_CATEGORIES;

  const worksCategoriesConfig = {
    showCategoryBar: worksPage.showCategoryBar !== false,
    categories: normalizeWithAll(worksCategories),
  };

  const personalCategoriesConfig = {
    showCategoryBar: personalPage.showCategoryBar !== false,
    categories: normalizeWithAll(personalCategories),
  };

  const settings = dbSettings || {
    isHiringOpen: true,
    availabilityMsg: '',
    maintenanceMode: false,
    analyticsEnabled: true,
    sessionTimeoutMinutes: 5,
    heroContent: null,
    aboutContent: null,
    themeConfig: null,
  };

  return { worksCategoriesConfig, personalCategoriesConfig, settings };
}
