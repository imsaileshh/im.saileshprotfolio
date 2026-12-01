import { Suspense } from 'react';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { DashboardSkeleton } from '@/components/dashboard/DashboardSkeleton';
import View from '@/app/dashboard/(protected)/personal-projects/page-view';

export default function Page() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardPage view="personal-projects" component={View} />
    </Suspense>
  );
}
