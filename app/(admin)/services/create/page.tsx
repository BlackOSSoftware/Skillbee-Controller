import type { Metadata } from 'next';
import { ModuleGate } from '@/components/layout/module-gate';
import { ServiceEditor } from '@/features/services/components/service-editor';

export const metadata: Metadata = { title: 'Add Service' };

export const instant = false;

export default function CreateServicePage() {
  return (
    <ModuleGate slug="services">
      <ServiceEditor />
    </ModuleGate>
  );
}
