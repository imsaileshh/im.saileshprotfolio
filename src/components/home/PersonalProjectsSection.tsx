'use client';

import { Terminal } from 'lucide-react';
import { ProjectCardGrid, ShowcaseProjectItem } from '@/components/projects/ProjectShowcaseItem';
import { HomeSectionHeader } from '@/components/home/HomeSectionHeader';

export type PersonalProjectItem = ShowcaseProjectItem;

export interface PersonalProjectsSectionProps {
  personalProjects: PersonalProjectItem[];
  label?: string;
  heading?: string;
  description?: string;
}

export function PersonalProjectsSection({
  personalProjects,
  heading = 'Personal Projects',
}: PersonalProjectsSectionProps) {
  // Show up to 3 featured/published personal projects in the 3-column row
  const displayProjects = personalProjects.slice(0, 3);

  if (!displayProjects || displayProjects.length === 0) return null;

  return (
    <section
      id="personal-projects"
      className="relative py-8 sm:py-12 md:py-16 lg:py-20 px-4 sm:px-6 md:px-10 lg:px-14 w-full"
    >
      <div className="max-w-[1240px] mx-auto">
        <HomeSectionHeader
          icon={Terminal}
          heading={heading}
          viewAllHref="/personal-projects"
          actionText="All Personal Projects"
          isPersonal={true}
        />

        <ProjectCardGrid projects={displayProjects} projectType="personal" />
      </div>
    </section>
  );
}
