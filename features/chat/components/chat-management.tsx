'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Headset,
  MessageCircle,
  Search,
  SendHorizonal,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { useConversation, useStaffChats, useChatScope, type OptimisticMessage } from '../hooks';
import type { ChatConversation, ChatUserRef } from '@/types/chat';

/* ---------- display helpers ---------- */

function displayName(user: ChatUserRef | null | undefined): string {
  if (!user) return 'Unknown';
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
  return name || user.name || user.email || 'Unknown';
}

function initialsOf(user: ChatUserRef | null | undefined): string {
  if (!user) return '?';
  const parts = [user.firstName, user.lastName].filter(Boolean) as string[];
  const letters = parts.length ? parts.map((p) => p[0]) : [(user.email || user.name || '?')[0]];
  return letters.join('').slice(0, 2).toUpperCase();
}

function formatListTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

function formatMessageTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (d.toDateString() === now.toDateString()) return time;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return `Yesterday, ${time}`;
  return `${d.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })}, ${time}`;
}

function formatDaySeparator(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return 'Today';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function sameDay(a: string, b: string): boolean {
  return new Date(a).toDateString() === new Date(b).toDateString();
}

function messageStatusLabel(status: string | undefined): string {
  if (status === 'read') return 'Read';
  if (status === 'delivered') return 'Delivered';
  return 'Sent';
}

function Avatar({ user, size = 'md' }: { user: ChatUserRef | null | undefined; size?: 'sm' | 'md' }) {
  const cls = size === 'sm' ? 'size-8 text-[11px]' : 'size-9 text-xs';
  if (user?.profileImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={user.profileImage} alt={displayName(user)} className={cn('rounded-full object-cover ring-1 ring-line', cls)} />
    );
  }
  return (
    <span className={cn('flex items-center justify-center rounded-full bg-primary/10 font-semibold text-primary ring-1 ring-primary/20', cls)}>
      {user?.role === 'support' ? <Headset className="size-4" aria-hidden /> : initialsOf(user)}
    </span>
  );
}

/* ---------- conversation list ---------- */

function ConversationListItem({
  conv,
  scope,
  selected,
  onSelect,
}: {
  conv: ChatConversation;
  scope: 'admin' | 'instructor';
  selected: boolean;
  onSelect: () => void;
}) {
  const other = conv.student;
  const unreadCount = conv.unreadForViewer ?? (scope === 'instructor' ? conv.unread.instructor : conv.unread.support);
  const unread = unreadCount > 0 && !selected;
  const kindLabel =
    conv.kind === 'student_instructor' ? 'Instructor chat' : conv.kind === 'general' ? 'General chat' : 'Support chat';

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'relative flex w-full items-center gap-3 overflow-hidden rounded-xl border px-3 py-3 text-left transition-all duration-200',
        selected
          ? 'border-primary/40 bg-primary/5'
          : unread
            ? 'border-primary/25 bg-primary/[0.07] hover:bg-primary/10'
            : 'border-transparent hover:border-line hover:bg-surface-2'
      )}
    >
      {unread ? <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-primary" aria-hidden /> : null}
      <span className="relative shrink-0">
        <Avatar user={other} />
        {unread ? (
          <span className="pointer-events-none absolute -right-0.5 -top-0.5 flex size-3.5" aria-hidden>
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex size-3.5 rounded-full border-2 border-surface bg-primary" />
          </span>
        ) : null}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className={cn('truncate text-sm text-ink', unread ? 'font-bold' : 'font-semibold')}>{displayName(other)}</p>
          {unread ? (
            <span className="ml-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-fg shadow-sm shadow-primary/30">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          ) : null}
        </div>
        <p className="truncate text-xs text-ink-muted">{conv.course?.title ?? (conv.kind === 'general' ? 'General support' : 'Course')}</p>
        <div className="mt-0.5 flex items-center gap-1.5">
          <p className={cn('min-w-0 flex-1 truncate text-xs', unread ? 'font-medium text-ink' : 'text-ink-subtle')}>
            <span className="font-medium">{kindLabel}:</span> {conv.lastMessagePreview || 'No messages yet'}
          </p>
          {conv.lastMessageAt ? (
            <span className={cn('shrink-0 text-[10px]', unread ? 'font-semibold text-primary' : 'text-ink-subtle')}>
              {formatListTime(conv.lastMessageAt)}
            </span>
          ) : null}
        </div>
      </div>
    </button>
  );
}

/* ---------- thread ---------- */

function ThreadHeader({ conv }: { conv: ChatConversation }) {
  return (
    <div className="flex shrink-0 items-center gap-3 border-b border-line bg-surface px-4 py-3">
      <Avatar user={conv.student} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink">{displayName(conv.student)}</p>
        <p className="truncate text-xs text-ink-muted">
          {conv.course?.title ?? (conv.kind === 'general' ? 'General support chat' : 'Course')}
          {conv.instructor ? ` · Instructor: ${displayName(conv.instructor)}` : ''}
          {' · '}
          {conv.kind === 'student_instructor' ? 'Student ↔ Instructor' : 'Student ↔ Support'}
        </p>
      </div>
      <span className={cn('rounded-full px-2.5 py-1 text-[11px] font-medium', kindBadgeClass(conv.kind))}>
        {conv.kind === 'student_instructor' ? 'Instructor' : 'Support'}
      </span>
    </div>
  );
}

function kindBadgeClass(kind: string): string {
  if (kind === 'student_instructor') return 'bg-violet-500/10 text-violet-600 dark:text-violet-300';
  if (kind === 'general') return 'bg-amber-500/10 text-amber-600 dark:text-amber-300';
  return 'bg-primary/10 text-primary';
}

function DaySeparator({ label }: { label: string }) {
  return (
    <div className="my-4 flex items-center gap-3" role="separator">
      <span className="h-px flex-1 bg-line" />
      <span className="rounded-full bg-surface-2 px-3 py-1 text-[11px] font-medium text-ink-muted">{label}</span>
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

function ChatThread({ conv, scope, currentUserId }: { conv: ChatConversation; scope: 'admin' | 'instructor'; currentUserId: string }) {
  const thread = useConversation(scope, conv.id);
  const typingLabel = thread.peerTyping
    ? ['admin', 'super_admin'].includes(thread.peerTyping.role)
      ? 'SkillBee Support'
      : thread.peerTyping.userName
    : null;
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);

  useEffect(() => {
    const el = scrollRef.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [thread.messages.length, thread.messages[thread.messages.length - 1]?.id]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    if (el.scrollTop < 60 && thread.hasMore && !thread.loadingOlder) {
      const prevHeight = el.scrollHeight;
      thread.loadOlder();
      requestAnimationFrame(() => {
        if (el) el.scrollTop = el.scrollHeight - prevHeight;
      });
    }
  };

  const submit = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    thread.notifyTyping(false);
    stickToBottom.current = true;
    try {
      await thread.send(text);
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  const senderName = (msg: OptimisticMessage): string => {
    if (msg.senderKind === 'support') return 'SkillBee Support';
    if (msg.senderKind === 'student') return displayName(conv.student);
    if (msg.senderKind === 'instructor') return displayName(conv.instructor);
    return 'Unknown';
  };

  return (
    <div className="relative flex h-full min-h-0 min-w-0 flex-col">
      <ThreadHeader conv={conv} />

      <div ref={scrollRef} onScroll={handleScroll} className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-4">
        {thread.loadingOlder ? <p className="pb-2 text-center text-xs text-ink-subtle">Loading older messages…</p> : null}
        {thread.hasMore && !thread.loadingOlder ? (
          <button
            type="button"
            onClick={thread.loadOlder}
            className="mx-auto mb-3 block rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted hover:bg-surface-2"
          >
            Load earlier messages
          </button>
        ) : null}

        {thread.initialLoading ? (
          <div className="flex h-full items-center justify-center">
            <div className="size-8 animate-spin rounded-full border-2 border-line border-t-primary" />
          </div>
        ) : thread.loadError && thread.messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <p className="text-sm font-medium text-ink">Couldn&apos;t load messages</p>
            <p className="max-w-xs text-xs text-ink-muted">{thread.loadError}</p>
            <Button size="sm" variant="secondary" onClick={() => void thread.refresh()}>
              Retry
            </Button>
          </div>
        ) : thread.messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-surface-2 text-ink-muted">
              <MessageCircle className="size-5" aria-hidden />
            </span>
            <p className="text-sm font-medium text-ink">No messages yet</p>
            <p className="max-w-xs text-xs text-ink-muted">Start the conversation by sending the first message.</p>
          </div>
        ) : (
          <div className="space-y-1">
            {thread.messages.map((msg, idx) => {
              const mine = msg.senderId === currentUserId || (!msg.senderId && msg.senderKind === 'support');
              const prev = thread.messages[idx - 1];
              const showDay = !prev || !sameDay(prev.createdAt, msg.createdAt);
              const showSender = !mine && (!prev || prev.senderId !== msg.senderId || !sameDay(prev.createdAt, msg.createdAt));
              const failed = msg.failed;
              const pending = msg.pending;

              return (
                <div key={msg.id}>
                  {showDay ? <DaySeparator label={formatDaySeparator(msg.createdAt)} /> : null}
                  <div className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
                    <div className="min-w-0 max-w-[78%] sm:max-w-[65%]">
                      {showSender && !mine ? (
                        <p className="mb-0.5 px-1 text-[11px] font-medium text-ink-muted">{senderName(msg)}</p>
                      ) : null}
                      <div
                        className={cn(
                          'rounded-2xl px-3.5 py-2 text-sm leading-relaxed shadow-sm',
                          mine
                            ? 'rounded-br-md bg-primary text-primary-fg'
                            : 'rounded-bl-md border border-line bg-surface text-ink',
                          failed && 'border border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-100'
                        )}
                      >
                        <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{msg.content}</p>
                        <div className={cn('mt-1 flex items-center gap-1.5 text-[10px]', mine ? 'justify-end text-primary-fg/70' : 'text-ink-subtle')}>
                          <span title={new Date(msg.createdAt).toLocaleString()}>{formatMessageTime(msg.createdAt)}</span>
                          {mine && !failed ? (
                            <span className="font-medium">{pending ? 'Sending…' : messageStatusLabel(msg.status)}</span>
                          ) : null}
                          {failed ? (
                            <button
                              type="button"
                              onClick={() => msg.clientMessageId && thread.retry(msg.clientMessageId)}
                              className="inline-flex items-center gap-1 font-semibold text-rose-600 hover:underline dark:text-rose-300"
                            >
                              <AlertCircle className="size-3" aria-hidden /> Failed · Retry
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-line bg-surface p-3">
        {typingLabel ? (
          <p className="mb-1.5 px-1 text-[11px] font-medium text-primary" aria-live="polite">
            {typingLabel} is typing…
          </p>
        ) : null}
        <div className="flex items-end gap-2">
          <textarea
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              thread.notifyTyping(e.target.value.trim().length > 0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void submit();
              }
            }}
            placeholder={scope === 'instructor' ? 'Reply to student…' : 'Reply as SkillBee Support…'}
            rows={1}
            maxLength={4000}
            className="max-h-32 min-h-10 flex-1 resize-none rounded-xl border border-field-border bg-field px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            aria-label="Message"
          />
          <Button onClick={() => void submit()} disabled={!draft.trim() || sending} size="md" className="h-10 px-4">
            <SendHorizonal className="size-4" aria-hidden />
            Send
          </Button>
        </div>
        <p className="mt-1.5 px-1 text-[10px] text-ink-subtle">
          {scope === 'instructor'
            ? 'Enter to send · Shift + Enter for a new line'
            : 'Replies are shown to the student as SkillBee Support.'}
        </p>
      </div>
    </div>
  );
}

/* ---------- page ---------- */

export function ChatManagement() {
  const scope = useChatScope();
  const { user } = useAuth();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list');
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<'' | 'student_instructor' | 'student_support' | 'general'>('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search, 350);

  const chats = useStaffChats({
    q: debouncedSearch || undefined,
    kind: kindFilter || undefined,
    page,
    limit: 20,
  });

  const items = chats.data?.data ?? [];
  const pagination = chats.data?.pagination;
  const selected = items.find((c) => c.id === selectedId) ?? null;
  const totalUnread = items.reduce((sum, c) => sum + (c.unreadForViewer ?? 0), 0);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-ink">Chat Management</h1>
        <p className="mt-1 text-sm text-ink-muted">
          {scope === 'instructor'
            ? 'Student conversations for your assigned courses.'
            : 'All course conversations across students, instructors and support.'}
          {totalUnread > 0 ? ` ${totalUnread} unread.` : ''}
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
        <div className="grid h-[calc(100vh-15rem)] min-h-[480px] grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)]">
          {/* List pane */}
          <aside className={cn('min-h-0 flex-col border-line bg-surface-2/50 lg:flex lg:border-r', mobileView === 'chat' ? 'hidden' : 'flex')}>
            <div className="shrink-0 space-y-2 border-b border-line p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                  placeholder="Search student, instructor, course…"
                  className="h-9 w-full rounded-lg border border-field-border bg-field pl-9 pr-3 text-sm text-ink placeholder:text-ink-subtle focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  aria-label="Search conversations"
                />
              </div>
              <div className="flex gap-2">
                <select
                  value={kindFilter}
                  onChange={(e) => { setKindFilter(e.target.value as '' | 'student_instructor' | 'student_support' | 'general'); setPage(1); }}
                  className="h-9 flex-1 rounded-lg border border-field-border bg-field px-2 text-xs text-ink focus:border-primary focus:outline-none"
                  aria-label="Filter by type"
                >
                  <option value="">All types</option>
                  <option value="student_instructor">Instructor chats</option>
                  <option value="student_support">Support chats</option>
                  <option value="general">General chats</option>
                </select>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-2">
              {chats.isPending ? (
                <div className="space-y-2 p-2">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 rounded-xl" />
                  ))}
                </div>
              ) : chats.isError ? (
                <ErrorState error={chats.error} onRetry={() => chats.refetch()} />
              ) : items.length === 0 ? (
                <EmptyState
                  icon={<MessageCircle className="size-6" aria-hidden />}
                  title="No conversations"
                  description={debouncedSearch ? 'No conversations match your search.' : 'Course chats will appear here.'}
                />
              ) : (
                <ul className="space-y-1">
                  {items.map((conv) => (
                    <li key={conv.id}>
                      <ConversationListItem
                        conv={conv}
                        scope={scope}
                        selected={selectedId === conv.id}
                        onSelect={() => {
                          setSelectedId(conv.id);
                          setMobileView('chat');
                        }}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {pagination && pagination.totalPages > 1 ? (
              <div className="flex shrink-0 items-center justify-between border-t border-line px-3 py-2 text-xs text-ink-muted">
                <span>
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <div className="flex gap-1.5">
                  <Button size="sm" variant="secondary" disabled={!pagination.hasPreviousPage || chats.isFetching} onClick={() => setPage(page - 1)}>
                    Prev
                  </Button>
                  <Button size="sm" variant="secondary" disabled={!pagination.hasNextPage || chats.isFetching} onClick={() => setPage(page + 1)}>
                    Next
                  </Button>
                </div>
              </div>
            ) : null}
          </aside>

          {/* Thread pane */}
          <section className={cn('min-h-0 min-w-0', mobileView === 'list' ? 'hidden lg:block' : 'block')}>
            {selected && user ? (
              <div className="flex h-full min-h-0 min-w-0 flex-col">
                <div className="flex shrink-0 items-center gap-2 border-b border-line px-3 py-2 lg:hidden">
                  <button
                    type="button"
                    onClick={() => setMobileView('list')}
                    className="flex size-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-2"
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft className="size-4" aria-hidden />
                  </button>
                  <p className="truncate text-sm font-semibold text-ink">{displayName(selected.student)}</p>
                </div>
                <div className="min-h-0 flex-1">
                  <ChatThread conv={selected} scope={scope} currentUserId={user.id} />
                </div>
              </div>
            ) : (
              <div className="hidden h-full items-center justify-center p-8 lg:flex">
                <div className="max-w-sm text-center">
                  <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <MessageCircle className="size-7" aria-hidden />
                  </span>
                  <h2 className="mt-4 text-base font-semibold text-ink">Select a conversation</h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    {scope === 'instructor'
                      ? 'Open a student conversation to read and reply.'
                      : 'Open any course conversation to monitor or reply as SkillBee Support.'}
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
