import type { Metadata } from 'next';
import { ModuleGate } from '@/components/layout/module-gate';
import { CompanyStatisticsWorkspace } from '@/features/company-statistics/components/company-statistics-workspace';

export const metadata: Metadata = { title: 'Company Statistics' };

/** Admin pages render only after the client verifies the session. */
export const instant = false;

export default function CompanyStatisticsPage() {
  return (
    <ModuleGate slug="company-statistics">
      <CompanyStatisticsWorkspace />
    </ModuleGate>
  );
}
