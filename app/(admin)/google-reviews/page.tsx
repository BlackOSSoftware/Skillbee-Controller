import type { Metadata } from 'next';
import { ModuleGate } from '@/components/layout/module-gate';
import { GoogleReviewsWorkspace } from '@/features/google-reviews/components/google-reviews-workspace';

export const metadata: Metadata = { title: 'Google Reviews' };

/** Admin pages render only after the client verifies the session. */
export const instant = false;

export default function GoogleReviewsPage() {
  return (
    <ModuleGate slug="google-reviews">
      <GoogleReviewsWorkspace />
    </ModuleGate>
  );
}
