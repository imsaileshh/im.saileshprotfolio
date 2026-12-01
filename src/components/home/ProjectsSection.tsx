'use client';

import { FolderGit2 } from 'lucide-react';
import { ProjectCardGrid, ShowcaseProjectItem } from '@/components/projects/ProjectShowcaseItem';
import { HomeSectionHeader } from '@/components/home/HomeSectionHeader';

export type ProjectCardItem = ShowcaseProjectItem;

export interface ProjectsSectionProps {
  projects: ProjectCardItem[];
  label?: string;
  heading?: string;
  description?: string;
}

export function ProjectsSection({
  projects,
  heading = 'Works',
}: ProjectsSectionProps) {
  // Show up to 3 featured/published projects in the 3-column row
  const displayProjects = projects.slice(0, 3);

  if (!displayProjects || displayProjects.length === 0) return null;

  return (
    <section
      id="works"
      className="relative py-8 sm:py-12 md:py-16 lg:py-20 px-4 sm:px-6 md:px-10 lg:px-14 w-full"
    >
      <div className="max-w-[1240px] mx-auto">
        <HomeSectionHeader
          icon={FolderGit2}
          heading={heading}
          viewAllHref="/works"
          actionText="All Works"
          isPersonal={false}
        />

        <ProjectCardGrid projects={displayProjects} projectType="work" />
      </div>
    </section>
  );
}
