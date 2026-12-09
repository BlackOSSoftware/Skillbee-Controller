import type { Metadata } from 'next';
import { ModuleGate } from '@/components/layout/module-gate';
import { CategoriesManager } from '@/features/services/components/categories-manager';

export const metadata: Metadata = { title: 'Service Categories' };

export const instant = false;

export default function ServiceCategoriesPage() {
  return (
    <ModuleGate slug="service-categories">
      <CategoriesManager />
    </ModuleGate>
  );
}
