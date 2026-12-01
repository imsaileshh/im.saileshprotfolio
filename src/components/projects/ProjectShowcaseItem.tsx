'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { ProjectCover } from '@/components/projects/ProjectCover';

export interface ShowcaseProjectItem {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  category?: string | null;
  year?: string | null;
  coverUrl: string;
  technologies?: string[] | null;
  tags?: string[] | null;
  liveUrl?: string | null;
  hasCaseStudy?: boolean;
  caseStudySlug?: string | null;
  projectType?: 'work' | 'personal';
}

export interface ProjectShowcaseItemProps {
  project: ShowcaseProjectItem;
  index: number;
  projectType?: 'work' | 'personal';
  onLivePreview?: (project: { title: string; liveUrl?: string | null }) => void;
  isCarousel?: boolean;
}

export function ProjectShowcaseItem({
  project,
  index,
  projectType = 'work',
}: ProjectShowcaseItemProps) {
  const type = project.projectType || projectType;
  const isPersonal = type === 'personal';

  const detailHref = isPersonal
    ? `/personal-projects/${project.slug}`
    : project.hasCaseStudy && project.caseStudySlug
    ? `/works/${project.caseStudySlug}`
    : `/works/${project.slug}`;

  const displayCategory =
    project.category || (isPersonal ? 'Personal Project' : 'Website Project');

  return (
    <article className="relative -ml-px -mt-px border border-[var(--grid-border)] bg-[var(--card)] dark:bg-[var(--panel)] transition-colors duration-200 hover:bg-[var(--card-hover)] dark:hover:bg-foreground/[0.015]">
      <Link
        href={detailHref}
        className="group flex flex-col h-full p-5 sm:p-6 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
      >
        {/* Top Cover Thumbnail */}
        <div className="relative w-full mb-5 overflow-hidden rounded-[12px] border border-border/70 bg-[var(--panel)] dark:bg-[var(--card)]">
          <ProjectCover
            src={project.coverUrl}
            alt={project.title}
            aspectRatio="16/10"
            className="w-full !rounded-none"
            imageClassName="transition-transform duration-500 ease-out group-hover:scale-[1.025]"
            sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 380px"
            fallbackSrc={`/images/projects/project${(index % 4) + 1}.svg`}
          />
        </div>

        {/* Project Title (underlines on hover matching reference) */}
        <h3 className="font-display text-[18px] sm:text-[19px] lg:text-[20px] font-medium leading-[1.32] tracking-[-0.015em] text-foreground mb-2.5 group-hover:underline decoration-foreground/85 decoration-[1.5px] underline-offset-[4px]">
          {project.title}
        </h3>

        {/* Short Description */}
        {project.description && (
          <p className="text-[13.5px] sm:text-[14px] leading-[1.6] text-[var(--text-secondary)] font-normal line-clamp-4 mb-6">
            {project.description}
          </p>
        )}

        {/* Bottom-Aligned Category Pill + View Action Button */}
        <div className="mt-auto pt-1 flex items-center justify-between gap-2">
          <span className="inline-flex items-center px-2.5 py-1 rounded-full border border-[var(--grid-border)] bg-foreground/[0.03] text-[11.5px] font-normal text-[var(--text-secondary)] leading-none truncate max-w-[52%]">
            {displayCategory}
          </span>

          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--grid-border)] bg-foreground/[0.02] text-[11.5px] font-medium text-foreground/85 leading-none whitespace-nowrap shrink-0 transition-all duration-200 group-hover:border-accent/40 group-hover:bg-accent/[0.08] group-hover:text-accent">
            <span>{project.hasCaseStudy ? 'View Case Study' : 'View Project'}</span>
            <ArrowUpRight
              size={13}
              strokeWidth={2}
              className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0"
              aria-hidden="true"
            />
          </span>
        </div>
      </Link>
    </article>
  );
}

export interface ProjectCardGridProps {
  projects: ShowcaseProjectItem[];
  projectType?: 'work' | 'personal';
}

export function ProjectCardGrid({
  projects,
  projectType = 'work',
}: ProjectCardGridProps) {
  if (!projects || projects.length === 0) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 pl-px pt-px w-full">
      {projects.map((project, idx) => (
        <ProjectShowcaseItem
          key={project.id || idx}
          project={project}
          index={idx}
          projectType={projectType}
        />
      ))}
    </div>
  );
}
