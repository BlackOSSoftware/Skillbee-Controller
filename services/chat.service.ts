import { apiClient } from '@/lib/api-client';
import type { ApiEnvelope } from '@/types/api';
import type {
  ChatConversation,
  ChatMessagesPage,
  ChatScope,
  StaffChatsParams,
  StaffChatsResponse,
} from '@/types/chat';

function base(scope: ChatScope): string {
  return scope === 'instructor' ? '/instructor/chats' : '/admin/chats';
}

function compact<T extends object>(params: T): Partial<T> {
  return Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== '')) as Partial<T>;
}

export const chatService = {
  async list(scope: ChatScope, params: StaffChatsParams): Promise<StaffChatsResponse> {
    const res = await apiClient.get<StaffChatsResponse>(base(scope), { params: compact(params) });
    return { data: res.data.data, pagination: res.data.pagination };
  },

  async get(scope: ChatScope, id: string): Promise<ChatConversation> {
    const res = await apiClient.get<ApiEnvelope<ChatConversation>>(`${base(scope)}/${id}`);
    return res.data.data;
  },

  async messages(
    scope: ChatScope,
    id: string,
    opts: { before?: string; limit?: number } = {}
  ): Promise<ChatMessagesPage> {
    const params: Record<string, string | number> = {};
    if (opts.before) params.before = opts.before;
    if (opts.limit) params.limit = opts.limit;
    const res = await apiClient.get<{
      success: boolean;
      data: ChatMessagesPage['data'];
      pagination: ChatMessagesPage['pagination'];
    }>(`${base(scope)}/${id}/messages`, { params });
    return { data: res.data.data, pagination: res.data.pagination };
  },

  async send(
    scope: ChatScope,
    id: string,
    input: { content: string; clientMessageId?: string }
  ): Promise<{ message: import('@/types/chat').ChatMessage; conversation: ChatConversation; duplicate: boolean }> {
    const res = await apiClient.post<
      ApiEnvelope<{ message: import('@/types/chat').ChatMessage; conversation: ChatConversation; duplicate: boolean }>
    >(`${base(scope)}/${id}/messages`, input);
    return res.data.data;
  },

  async markRead(scope: ChatScope, id: string): Promise<void> {
    await apiClient.post(`${base(scope)}/${id}/read`);
  },

  /** Admin-only: toggle an instructor's student-chat permission. */
  async setInstructorChatPermission(instructorId: string, chatEnabled: boolean): Promise<{ id: string; chatEnabled: boolean }> {
    const res = await apiClient.patch<ApiEnvelope<{ id: string; chatEnabled: boolean }>>(
      `/admin/instructors/${instructorId}/chat-permission`,
      { chatEnabled }
    );
    return res.data.data;
  },
};
