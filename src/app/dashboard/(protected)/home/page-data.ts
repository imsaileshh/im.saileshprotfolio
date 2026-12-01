import 'server-only';
import type { DashboardPageInput } from '@/lib/dashboard/page-input';
import { prisma } from '@/lib/database/prisma';
import { WORK_WHERE_CLAUSE, PERSONAL_PROJECT_WHERE_CLAUSE } from '@/lib/constants/project-types';
import { resolveHomepageConfig, HomepageConfig } from '@/types/homepage-cms';

export async function loadPage(_props: DashboardPageInput) {
  // Authorization is already enforced at the API route boundary before invoking pageLoaders
  const [settings, workProjects, personalProjects, skillSections] = await Promise.all([
    prisma.siteSettings.findUnique({
      where: { id: 'singleton' },
    }),
    prisma.project.findMany({
      where: {
        published: true,
        archived: false,
        ...WORK_WHERE_CLAUSE,
      },
      include: {
        images: { orderBy: { order: 'asc' } },
      },
      orderBy: [{ featured: 'desc' }, { orderIndex: 'asc' }, { createdAt: 'desc' }],
    }),
    prisma.project.findMany({
      where: {
        published: true,
        archived: false,
        ...PERSONAL_PROJECT_WHERE_CLAUSE,
      },
      include: {
        images: { orderBy: { order: 'asc' } },
      },
      orderBy: [{ featured: 'desc' }, { orderIndex: 'asc' }, { createdAt: 'desc' }],
    }),
    prisma.skillSection.findMany({
      orderBy: { orderIndex: 'asc' },
      include: {
        skills: {
          orderBy: { orderIndex: 'asc' },
        },
      },
    }),
  ]);

  const defaultWorkIds = workProjects.map((p) => p.id);
  const defaultPersonalIds = personalProjects.map((p) => p.id);

  const initialConfig = resolveHomepageConfig(
    settings?.homepageConfig as unknown as Partial<HomepageConfig> | null,
    settings?.heroContent as Record<string, unknown> | null,
    settings?.aboutContent as Record<string, unknown> | null,
    defaultWorkIds,
    defaultPersonalIds,
  );
  return { settings, workProjects, personalProjects, skillSections, initialConfig };
}
