import type { Metadata } from 'next';
import { ModuleGate } from '@/components/layout/module-gate';
import { ServicesWorkspace } from '@/features/services/components/services-workspace';

export const metadata: Metadata = { title: 'Services' };

export const instant = false;

export default function ServicesPage() {
  return (
    <ModuleGate slug="services">
      <ServicesWorkspace />
    </ModuleGate>
  );
}
