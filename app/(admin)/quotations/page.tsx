import type { Metadata } from 'next';
import { ModuleGate } from '@/components/layout/module-gate';
import { QuotationsManagement } from '@/features/quotations/components/quotations-management';

export const metadata: Metadata = { title: 'Quotations' };

/** Admin pages render only after the client verifies the session. */
export const instant = false;

export default function QuotationsPage() {
  return (
    <ModuleGate slug="quotations">
      <QuotationsManagement />
    </ModuleGate>
  );
}
