'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Socket } from 'socket.io-client';
import { acquireChatSocket, releaseChatSocket } from '@/lib/socket';
import { chatService } from '@/services/chat.service';
import { ROLE_SLUGS } from '@/lib/roles';
import { useAuth } from '@/hooks/use-auth';
import type {
  ChatConversation,
  ChatMessage,
  ChatScope,
  StaffChatsParams,
} from '@/types/chat';

export const chatKeys = {
  all: ['chat'] as const,
  list: (scope: ChatScope, params: StaffChatsParams) => [...chatKeys.all, 'list', scope, params] as const,
  messages: (scope: ChatScope, id: string) => [...chatKeys.all, 'messages', scope, id] as const,
};

/** Resolve which staff chat surface the signed-in user gets. */
export function useChatScope(): ChatScope {
  const { user } = useAuth();
  return user?.role?.slug === ROLE_SLUGS.INSTRUCTOR ? 'instructor' : 'admin';
}

export function useStaffChats(params: StaffChatsParams) {
  const scope = useChatScope();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: chatKeys.list(scope, params),
    queryFn: () => chatService.list(scope, params),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });

  // Realtime: any conversation update refreshes the list (unread/preview/order).
  useEffect(() => {
    const socket = acquireChatSocket();
    const onConversation = () => {
      void queryClient.invalidateQueries({ queryKey: [...chatKeys.all, 'list', scope] });
    };
    socket.on('chat:conversation', onConversation);
    return () => {
      socket.off('chat:conversation', onConversation);
      releaseChatSocket();
    };
  }, [queryClient, scope]);

  return { ...query, scope };
}

/**
 * Global "unread chat" flag for the sidebar dot — works on every admin page.
 * Sums unreadForViewer across the first page of conversations (sorted by
 * lastMessageAt desc, so fresh unread always lands here) and refetches on
 * every chat:conversation socket event.
 */
export function useStaffChatUnreadDot(): boolean {
  const scope = useChatScope();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: [...chatKeys.all, 'unread-dot', scope],
    queryFn: async () => {
      const res = await chatService.list(scope, { limit: 50 });
      return res.data.reduce((sum, c) => sum + (c.unreadForViewer ?? 0), 0);
    },
    staleTime: 30_000,
  });

  useEffect(() => {
    const socket = acquireChatSocket();
    const onConversation = () => {
      void queryClient.invalidateQueries({ queryKey: [...chatKeys.all, 'unread-dot', scope] });
    };
    socket.on('chat:conversation', onConversation);
    return () => {
      socket.off('chat:conversation', onConversation);
      releaseChatSocket();
    };
  }, [queryClient, scope]);

  return (query.data ?? 0) > 0;
}

export interface OptimisticMessage extends ChatMessage {
  pending?: boolean;
  failed?: boolean;
}

interface SocketSendAck {
  ok: boolean;
  message?: ChatMessage;
  conversation?: ChatConversation;
  duplicate?: boolean;
  error?: { code: string; message: string };
}

function emitWithAck<T>(socket: Socket, event: string, payload: unknown): Promise<T> {
  return new Promise((resolve, reject) => {
    socket.timeout(15000).emit(event, payload, (err: Error | null, response: T) => {
      if (err) reject(err);
      else resolve(response);
    });
  });
}

export function useConversation(scope: ChatScope, conversationId: string | null) {
  const queryClient = useQueryClient();
  const [messages, setMessages] = useState<OptimisticMessage[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [nextBefore, setNextBefore] = useState<string | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);
  const [peerTyping, setPeerTyping] = useState<{ userName: string; role: string } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const messagesRef = useRef<OptimisticMessage[]>([]);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingEmitRef = useRef(0);
  messagesRef.current = messages;

  const upsertMessage = useCallback((msg: ChatMessage | OptimisticMessage) => {
    setMessages((prev) => {
      const idx = prev.findIndex(
        (m) => m.id === msg.id || (msg.clientMessageId && m.clientMessageId === msg.clientMessageId)
      );
      if (idx === -1) return [...prev, msg as OptimisticMessage];
      const next = [...prev];
      // Server messages never carry pending/failed — clear them explicitly.
      next[idx] = { ...next[idx], ...msg, pending: false, failed: false };
      return next;
    });
  }, []);

  const loadInitial = useCallback(async () => {
    if (!conversationId) return;
    setInitialLoading(true);
    setLoadError(null);
    try {
      const page = await chatService.messages(scope, conversationId, { limit: 50 });
      setMessages(page.data as OptimisticMessage[]);
      setHasMore(page.pagination.hasMore);
      setNextBefore(page.pagination.nextBefore);
      void chatService.markRead(scope, conversationId).catch(() => {});
      void queryClient.invalidateQueries({ queryKey: [...chatKeys.all, 'list', scope] });
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load messages');
    } finally {
      setInitialLoading(false);
    }
  }, [conversationId, scope, queryClient]);

  const loadOlder = useCallback(async () => {
    if (!conversationId || !nextBefore || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const page = await chatService.messages(scope, conversationId, { before: nextBefore, limit: 50 });
      setMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        const older = (page.data as OptimisticMessage[]).filter((m) => !seen.has(m.id));
        return [...older, ...prev];
      });
      setHasMore(page.pagination.hasMore);
      setNextBefore(page.pagination.nextBefore);
    } finally {
      setLoadingOlder(false);
    }
  }, [conversationId, scope, nextBefore, loadingOlder]);

  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      setHasMore(false);
      setNextBefore(null);
      return;
    }
    void loadInitial();

    const socket = acquireChatSocket();
    socketRef.current = socket;

    const join = () => socket.emit('chat:join', { conversationId });
    join();
    socket.on('connect', join);

    const onMessage = (payload: { conversation?: ChatConversation; message?: ChatMessage }) => {
      if (!payload?.message) return;
      if (payload.conversation?.id !== conversationId && payload.message.conversationId !== conversationId) return;
      upsertMessage(payload.message);
      void chatService.markRead(scope, conversationId).catch(() => {});
      void queryClient.invalidateQueries({ queryKey: [...chatKeys.all, 'list', scope] });
    };

    const onConversation = (conv: ChatConversation) => {
      if (conv?.id === conversationId) {
        void queryClient.invalidateQueries({ queryKey: [...chatKeys.all, 'list', scope] });
      }
    };

    const onTyping = (payload: { conversationId?: string; userName?: string; role?: string; isTyping?: boolean }) => {
      if (payload?.conversationId !== conversationId) return;
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (payload.isTyping) {
        setPeerTyping({ userName: payload.userName || 'Someone', role: payload.role || '' });
        typingTimeoutRef.current = setTimeout(() => setPeerTyping(null), 3500);
      } else {
        setPeerTyping(null);
      }
    };

    socket.on('chat:message', onMessage);
    socket.on('chat:conversation', onConversation);
    socket.on('chat:typing', onTyping);

    return () => {
      socket.off('connect', join);
      socket.off('chat:message', onMessage);
      socket.off('chat:conversation', onConversation);
      socket.off('chat:typing', onTyping);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      socket.emit('chat:leave', { conversationId });
      releaseChatSocket();
    };
  }, [conversationId, scope, loadInitial, upsertMessage, queryClient]);

  const send = useCallback(
    async (content: string) => {
      if (!conversationId) return;
      const text = content.trim();
      if (!text) return;

      const clientMessageId = `cm-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const optimistic: OptimisticMessage = {
        id: `tmp-${clientMessageId}`,
        conversationId,
        senderId: '',
        senderRole: 'staff',
        senderKind: 'support',
        content: text,
        clientMessageId,
        status: 'sent',
        deliveredAt: null,
        readAt: null,
        createdAt: new Date().toISOString(),
        pending: true,
      };
      setMessages((prev) => [...prev, optimistic]);

      const socket = socketRef.current;
      const finish = (serverMsg: ChatMessage | undefined) => {
        if (serverMsg) upsertMessage(serverMsg);
        else {
          void chatService
            .messages(scope, conversationId, { limit: 20 })
            .then((page) => {
              setMessages((prev) => {
                const server = page.data as OptimisticMessage[];
                const pending = prev.filter((m) => m.pending || m.failed);
                const merged = [...server];
                for (const p of pending) {
                  if (!merged.some((m) => m.clientMessageId === p.clientMessageId)) merged.push(p);
                }
                return merged.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
              });
            })
            .catch(() => {});
        }
        void queryClient.invalidateQueries({ queryKey: [...chatKeys.all, 'list', scope] });
      };

      if (socket?.connected) {
        try {
          const ack = await emitWithAck<SocketSendAck>(socket, 'chat:send', {
            conversationId,
            content: text,
            clientMessageId,
          });
          if (ack?.ok && ack.message) {
            finish(ack.message);
            return;
          }
          throw new Error(ack?.error?.message || 'Send failed');
        } catch {
          // fall through to REST
        }
      }

      try {
        const res = await chatService.send(scope, conversationId, { content: text, clientMessageId });
        finish(res.message);
      } catch {
        setMessages((prev) =>
          prev.map((m) => (m.clientMessageId === clientMessageId ? { ...m, pending: false, failed: true } : m))
        );
      }
    },
    [conversationId, scope, upsertMessage, queryClient]
  );

  /** Emit typing state — throttled so keystrokes don't flood the socket. */
  const notifyTyping = useCallback(
    (isTyping: boolean) => {
      if (!conversationId) return;
      const socket = socketRef.current;
      if (!socket?.connected) return;
      const now = Date.now();
      if (isTyping && now - lastTypingEmitRef.current < 1500) return;
      lastTypingEmitRef.current = now;
      socket.emit('chat:typing', { conversationId, isTyping });
    },
    [conversationId]
  );

  const retry = useCallback(
    (clientMessageId: string) => {
      const msg = messagesRef.current.find((m) => m.clientMessageId === clientMessageId && m.failed);
      if (!msg || !conversationId) return;
      setMessages((prev) => prev.filter((m) => m.clientMessageId !== clientMessageId));
      void send(msg.content);
    },
    [conversationId, send]
  );

  return { messages, hasMore, loadingOlder, initialLoading, loadOlder, send, retry, peerTyping, notifyTyping, loadError, refresh: loadInitial };
}
