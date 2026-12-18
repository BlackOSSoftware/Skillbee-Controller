import type { Metadata } from 'next';
import { ModuleGate } from '@/components/layout/module-gate';
import { LiveMeetingsManagement } from '@/features/live-meetings/components/live-meetings-management';

export const metadata: Metadata = { title: 'Live Sessions' };

/** Admin pages render only after the client verifies the session. */
export const instant = false;

export default function LiveSessionsPage() {
  return (
    <ModuleGate slug="courses">
      <LiveMeetingsManagement />
    </ModuleGate>
  );
}
