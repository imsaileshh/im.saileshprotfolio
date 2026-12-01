import 'server-only';
import type { DashboardPageInput } from '@/lib/dashboard/page-input';

type LoaderFn = (input: DashboardPageInput) => Promise<unknown>;

// Lazy per-view imports so cold serverless invocations only evaluate the requested page module
export const pageLoaders: Record<string, LoaderFn> = {
  'about': (input) => import('@/app/dashboard/(protected)/about/page-data').then((m) => m.loadPage(input)),
  'analytics': (input) => import('@/app/dashboard/(protected)/analytics/page-data').then((m) => m.loadPage(input)),
  'case-studies': (input) => import('@/app/dashboard/(protected)/case-studies/page-data').then((m) => m.loadPage(input)),
  'case-studies-detail': (input) => import('@/app/dashboard/(protected)/case-studies/[id]/page-data').then((m) => m.loadPage(input)),
  'education': (input) => import('@/app/dashboard/(protected)/education/page-data').then((m) => m.loadPage(input)),
  'experience': (input) => import('@/app/dashboard/(protected)/experience/page-data').then((m) => m.loadPage(input)),
  'home': (input) => import('@/app/dashboard/(protected)/home/page-data').then((m) => m.loadPage(input)),
  'journeys': (input) => import('@/app/dashboard/(protected)/journeys/page-data').then((m) => m.loadPage(input)),
  'live': (input) => import('@/app/dashboard/(protected)/live/page-data').then((m) => m.loadPage(input)),
  'messages': (input) => import('@/app/dashboard/(protected)/messages/page-data').then((m) => m.loadPage(input)),
  'messages-detail': (input) => import('@/app/dashboard/(protected)/messages/[id]/page-data').then((m) => m.loadPage(input)),
  'overview': () => import('@/app/dashboard/(protected)/page-data').then((m) => m.loadPage()),
  'personal-projects-new': (input) => import('@/app/dashboard/(protected)/personal-projects/new/page-data').then((m) => m.loadPage(input)),
  'personal-projects': (input) => import('@/app/dashboard/(protected)/personal-projects/page-data').then((m) => m.loadPage(input)),
  'personal-projects-detail': (input) => import('@/app/dashboard/(protected)/personal-projects/[id]/page-data').then((m) => m.loadPage(input)),
  'projects-new': (input) => import('@/app/dashboard/(protected)/projects/new/page-data').then((m) => m.loadPage(input)),
  'projects': (input) => import('@/app/dashboard/(protected)/projects/page-data').then((m) => m.loadPage(input)),
  'projects-detail-case-study': (input) => import('@/app/dashboard/(protected)/projects/[id]/case-study/page-data').then((m) => m.loadPage(input)),
  'projects-detail-edit': (input) => import('@/app/dashboard/(protected)/projects/[id]/edit/page-data').then((m) => m.loadPage(input)),
  'projects-detail-layout': (input) => import('@/app/dashboard/(protected)/projects/[id]/page-data').then((m) => m.loadPage(input)),
  'projects-detail-success': (input) => import('@/app/dashboard/(protected)/projects/[id]/success/page-data').then((m) => m.loadPage(input)),
  'resume': (input) => import('@/app/dashboard/(protected)/resume/page-data').then((m) => m.loadPage(input)),
  'resume-detail-ats': (input) => import('@/app/dashboard/(protected)/resume/[id]/ats/page-data').then((m) => m.loadPage(input)),
  'resume-detail-compare': (input) => import('@/app/dashboard/(protected)/resume/[id]/compare/page-data').then((m) => m.loadPage(input)),
  'resume-detail-edit': (input) => import('@/app/dashboard/(protected)/resume/[id]/edit/page-data').then((m) => m.loadPage(input)),
  'resume-detail': (input) => import('@/app/dashboard/(protected)/resume/[id]/page-data').then((m) => m.loadPage(input)),
  'resume-detail-versions': (input) => import('@/app/dashboard/(protected)/resume/[id]/versions/page-data').then((m) => m.loadPage(input)),
  'settings': (input) => import('@/app/dashboard/(protected)/settings/page-data').then((m) => m.loadPage(input)),
  'stack': (input) => import('@/app/dashboard/(protected)/stack/page-data').then((m) => m.loadPage(input)),
  'visitors': (input) => import('@/app/dashboard/(protected)/visitors/page-data').then((m) => m.loadPage(input)),
  'visitors-detail': (input) => import('@/app/dashboard/(protected)/visitors/[id]/page-data').then((m) => m.loadPage(input)),
};
