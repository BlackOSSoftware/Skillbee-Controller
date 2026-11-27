export type ChatConversationKind = 'student_instructor' | 'student_support' | 'general';
export type ChatMessageStatus = 'sent' | 'delivered' | 'read';
export type ChatSenderKind = 'student' | 'instructor' | 'support';

export interface ChatUserRef {
  id: string | null;
  name: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  profileImage: string | null;
  role?: string | null;
}

export interface ChatCourseRef {
  id: string;
  title: string;
  slug?: string;
  thumbnail?: { secureUrl?: string; url?: string } | string | null;
}

export interface ChatConversation {
  id: string;
  /** Null for general (non-course) conversations. */
  courseId: string | null;
  kind: ChatConversationKind;
  studentId: string;
  instructorId: string | null;
  status: string;
  lastMessageAt: string | null;
  lastMessagePreview: string;
  unread: { student: number; instructor: number; support: number };
  unreadForViewer?: number;
  course?: ChatCourseRef | null;
  student?: ChatUserRef | null;
  instructor?: ChatUserRef | null;
  counterpart?: ChatUserRef | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderRole: string;
  senderKind: ChatSenderKind;
  content: string;
  clientMessageId: string | null;
  status: ChatMessageStatus;
  deliveredAt: string | null;
  readAt: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface ChatMessagesPage {
  data: ChatMessage[];
  pagination: { hasMore: boolean; nextBefore: string | null };
}

export interface StaffChatsParams {
  q?: string;
  status?: 'active' | 'closed';
  kind?: ChatConversationKind;
  courseId?: string;
  page?: number;
  limit?: number;
}

export interface StaffChatsResponse {
  data: ChatConversation[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

/** Which staff surface the current user talks through. */
export type ChatScope = 'admin' | 'instructor';
