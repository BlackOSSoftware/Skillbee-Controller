import type { Metadata } from 'next';
import { ModuleGate } from '@/components/layout/module-gate';
import { ChatManagement } from '@/features/chat/components/chat-management';

export const metadata: Metadata = { title: 'Chat' };

/** Admin pages render only after the client verifies the session. */
export const instant = false;

export default function ChatPage() {
  return (
    <ModuleGate slug="chat">
      <ChatManagement />
    </ModuleGate>
  );
}
