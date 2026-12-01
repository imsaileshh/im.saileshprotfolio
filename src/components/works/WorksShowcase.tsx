'use client';

import { useState, useMemo } from 'react';
import { FolderGit2 } from 'lucide-react';
import { ProjectCardGrid } from '@/components/projects/ProjectShowcaseItem';

export interface WorkItem {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  year: string;
  coverUrl: string;
  technologies: string[];
  liveUrl?: string | null;
  previewMode?: 'iframe' | 'external' | string | null;
  previewImageUrl?: string | null;
  hasCaseStudy?: boolean;
  caseStudySlug?: string | null;
}

const DEFAULT_CATEGORIES = [
  'All',
  'Web Development',
  'E-commerce',
  'UI/UX',
];

export interface WorksShowcaseProps {
  works: WorkItem[];
  categories?: string[];
  showCategoryBar?: boolean;
}

export function WorksShowcase({
  works,
  categories,
  showCategoryBar = true,
}: WorksShowcaseProps) {
  // Ensure 'All' is always the first option and categories are unique
  const finalCategories = useMemo(() => {
    const list = categories && categories.length > 0 ? categories : DEFAULT_CATEGORIES;
    const withoutAll = list.filter((c) => c.toLowerCase() !== 'all');
    return ['All', ...Array.from(new Set(withoutAll))];
  }, [categories]);

  const [activeCategory, setActiveCategory] = useState<string>('All');

  /* ── Filter works by category ── */
  const filteredWorks = useMemo(() => {
    if (!activeCategory || activeCategory.toLowerCase() === 'all') {
      return works;
    }

    return works.filter((work) => {
      const cat = (work.category || '').toLowerCase();
      const title = (work.title || '').toLowerCase();
      const activeLower = activeCategory.toLowerCase();

      if (activeLower === 'case studies') {
        return work.hasCaseStudy || cat.includes('case study') || cat.includes('study');
      }
      if (activeLower === 'web development') {
        return (
          cat.includes('web') ||
          cat.includes('frontend') ||
          cat.includes('fullstack') ||
          cat.includes('development') ||
          cat.includes('app') ||
          cat.includes('selected work') ||
          cat.includes('website')
        );
      }
      if (activeLower === 'e-commerce' || activeLower === 'ecommerce') {
        return (
          cat.includes('commerce') ||
          cat.includes('shopify') ||
          cat.includes('store') ||
          title.includes('store') ||
          title.includes('commerce')
        );
      }
      if (activeLower === 'ui/ux' || activeLower === 'ui' || activeLower === 'ux') {
        return cat.includes('ui') || cat.includes('ux') || cat.includes('design') || cat.includes('product');
      }

      return cat === activeLower || cat.includes(activeLower) || activeLower.includes(cat);
    });
  }, [works, activeCategory]);

  return (
    <div className="w-full">
      {/* ── Page Header: Icon + Works + Centered Subtitle ── */}
      <div className="text-center max-w-[760px] mx-auto mb-9 md:mb-11">
        <div className="flex items-center justify-center gap-2.5 sm:gap-3 mb-3.5">
          <FolderGit2 className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 text-accent shrink-0" />
          <h1 className="text-3xl sm:text-4xl md:text-[44px] font-display font-semibold tracking-tight text-foreground leading-tight">
            Works
          </h1>
        </div>
        <p className="text-muted text-base sm:text-lg leading-relaxed font-normal">
          Client projects, production web applications, e-commerce stores, and digital products.
        </p>
      </div>

      {/* ── Category Filters (Secondary, Compact, Centered) ── */}
      {showCategoryBar && finalCategories.length > 0 && works.length > 0 && (
        <div className="mb-10 md:mb-14 border-b border-border-subtle/40 pb-5">
          <div className="overflow-x-auto scrollbar-hide no-scrollbar -mx-4 sm:mx-0">
            <div className="flex items-center gap-2 sm:gap-3 w-max mx-auto py-1 px-4 sm:px-0">
              {finalCategories.map((category) => {
                const isActive = activeCategory.toLowerCase() === category.toLowerCase();

                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setActiveCategory(category)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-mono transition-all duration-200 cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-foreground text-[var(--card)] dark:text-[var(--bg)] font-medium shadow-xs'
                        : 'border border-border-subtle bg-[var(--card)]/80 dark:bg-transparent text-muted hover:text-foreground hover:bg-[var(--card)] hover:border-foreground/20'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── 3-Column Bordered Project Card Grid ── */}
      {filteredWorks.length > 0 ? (
        <ProjectCardGrid projects={filteredWorks} projectType="work" />
      ) : (
        <div className="rounded-2xl border border-dashed border-border-subtle bg-[var(--card)] p-12 text-center">
          <FolderGit2 size={28} className="mx-auto text-accent mb-3" />
          <p className="text-sm text-muted">No projects in this category yet.</p>
        </div>
      )}
    </div>
  );
}
