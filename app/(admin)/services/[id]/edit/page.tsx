import type { Metadata } from 'next';
import { ModuleGate } from '@/components/layout/module-gate';
import { ServiceEditor } from '@/features/services/components/service-editor';

export const metadata: Metadata = { title: 'Edit Service' };

export const instant = false;

export default async function EditServicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <ModuleGate slug="services">
      <ServiceEditor serviceId={id} />
    </ModuleGate>
  );
}
