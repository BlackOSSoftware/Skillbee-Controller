'use client';

import { useQuery } from '@tanstack/react-query';
import { Code2, Mail, Search, Type, Users, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { cn } from '@/lib/cn';
import { normalizeApiError } from '@/lib/api-error';
import { useToast } from '@/providers/toast-provider';
import { coursesService } from '@/services/courses.service';
import { usersService } from '@/services/users.service';
import type { BroadcastAudience, SendBroadcastInput } from '@/types/newsletter';
import type { AdminUser } from '@/types/users';
import { useSendBroadcast } from '@/features/newsletter/hooks';

const TITLE_MAX = 200;
const MESSAGE_MAX = 20000;
const HTML_MAX = 100000;

const AUDIENCES: { value: BroadcastAudience; label: string; hint: string }[] = [
  { value: 'users', label: 'Specific users', hint: 'Pick one or more students/users by name or email.' },
  { value: 'course', label: 'Course enrollees', hint: 'Email every enrolled student of a course.' },
  { value: 'all', label: 'All users', hint: 'Email every non-suspended user account.' },
];

type BodyMode = 'text' | 'html';

interface FormState {
  title: string;
  message: string;
  htmlBody: string;
}

function userLabel(u: AdminUser) {
  const name = [u.firstName, u.lastName].filter(Boolean).join(' ').trim();
  return name ? `${name} — ${u.email}` : u.email;
}

export function SendEmailDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const send = useSendBroadcast();
  const [audience, setAudience] = useState<BroadcastAudience>('users');
  const [bodyMode, setBodyMode] = useState<BodyMode>('text');
  const [v, setV] = useState<FormState>({ title: '', message: '', htmlBody: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof FormState | 'audience', string>>>({});
  const [confirming, setConfirming] = useState(false);

  const [userSearch, setUserSearch] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<AdminUser[]>([]);
  const [courseId, setCourseId] = useState('');

  const debouncedSearch = useDebouncedValue(userSearch.trim(), 300);
  const userQuery = useQuery({
    queryKey: ['send-email-users', debouncedSearch],
    queryFn: () => usersService.list({ page: 1, limit: 8, search: debouncedSearch || undefined }),
    enabled: open && audience === 'users',
  });
  const coursesQuery = useQuery({
    queryKey: ['send-email-courses'],
    queryFn: () => coursesService.list({ page: 1, limit: 100 }),
    enabled: open && audience === 'course',
  });

  const courses = coursesQuery.data?.data ?? [];
  const results = useMemo(() => userQuery.data?.users ?? [], [userQuery.data]);
  const selectedIds = useMemo(() => new Set(selectedUsers.map((u) => u.id)), [selectedUsers]);

  const pending = send.isPending;
  const dirty =
    v.title.trim() !== '' || v.message.trim() !== '' || v.htmlBody.trim() !== '' || selectedUsers.length > 0 || courseId !== '';

  function set<K extends keyof FormState>(key: K, value: string) {
    setV((s) => ({ ...s, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function toggleUser(u: AdminUser) {
    setSelectedUsers((prev) => (prev.some((x) => x.id === u.id) ? prev.filter((x) => x.id !== u.id) : [...prev, u]));
    setErrors((e) => ({ ...e, audience: undefined }));
  }

  function validate(): boolean {
    const next: Partial<Record<keyof FormState | 'audience', string>> = {};
    if (!v.title.trim()) next.title = 'Title is required.';
    else if (v.title.trim().length > TITLE_MAX) next.title = `Title must be ${TITLE_MAX} characters or less.`;
    if (bodyMode === 'text') {
      if (!v.message.trim()) next.message = 'Message is required.';
      else if (v.message.length > MESSAGE_MAX) next.message = `Message must be ${MESSAGE_MAX.toLocaleString()} characters or less.`;
    } else {
      if (!v.htmlBody.trim()) next.htmlBody = 'HTML body is required.';
      else if (v.htmlBody.length > HTML_MAX) next.htmlBody = `HTML body must be ${HTML_MAX.toLocaleString()} characters or less.`;
    }
    if (audience === 'users' && !selectedUsers.length) next.audience = 'Select at least one recipient.';
    if (audience === 'course' && !courseId) next.audience = 'Select a course.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function buildInput(): SendBroadcastInput {
    const base = { title: v.title.trim(), audience };
    if (bodyMode === 'html') {
      return { ...base, htmlBody: v.htmlBody, message: v.message.trim() || undefined };
    }
    return { ...base, message: v.message };
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!validate() || pending) return;
    setConfirming(true);
  }

  function confirmSend() {
    if (pending) return;
    const input = buildInput();
    if (audience === 'users') input.userIds = selectedUsers.map((u) => u.id);
    if (audience === 'course') input.courseId = courseId;
    send.mutate(input, {
      onSuccess: (res) => {
        toast.success(
          'Email queued',
          `${res.queued.toLocaleString('en-IN')} of ${res.total.toLocaleString('en-IN')} emails queued${res.failed ? ` · ${res.failed} failed` : ''}.`
        );
        setConfirming(false);
        onClose();
        reset();
      },
      onError: (err) => {
        setConfirming(false);
        toast.error('Could not send email', normalizeApiError(err).message);
      },
    });
  }

  function reset() {
    setV({ title: '', message: '', htmlBody: '' });
    setErrors({});
    setAudience('users');
    setBodyMode('text');
    setUserSearch('');
    setSelectedUsers([]);
    setCourseId('');
    setConfirming(false);
  }

  function handleClose() {
    if (pending) return;
    if (dirty && !window.confirm('Discard this email draft?')) return;
    reset();
    onClose();
  }

  const audienceLabel = AUDIENCES.find((a) => a.value === audience)?.label ?? '';
  const recipientSummary =
    audience === 'users'
      ? `${selectedUsers.length} selected user${selectedUsers.length === 1 ? '' : 's'}`
      : audience === 'course'
        ? courses.find((c) => c.id === courseId)?.title ?? 'selected course'
        : 'all non-suspended users';

  return (
    <>
      <Dialog
        open={open && !confirming}
        onClose={handleClose}
        title="Send mail"
        description="Compose a branded email and send it to selected users, a course's enrollees, or all users."
        size="lg"
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-ink-muted">{recipientSummary}</span>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={handleClose} disabled={pending}>
                Cancel
              </Button>
              <Button onClick={submit} disabled={pending || !dirty}>
                {pending ? 'Sending…' : 'Review & send'}
              </Button>
            </div>
          </div>
        }
      >
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field id="send-audience" label="Send to" error={errors.audience}>
            <div className="grid gap-2 sm:grid-cols-3">
              {AUDIENCES.map((a) => (
                <button
                  key={a.value}
                  type="button"
                  onClick={() => {
                    setAudience(a.value);
                    setErrors((e) => ({ ...e, audience: undefined }));
                  }}
                  className={cn(
                    'rounded-lg border px-3 py-2.5 text-left transition-colors',
                    audience === a.value
                      ? 'border-primary bg-primary/5 ring-1 ring-primary'
                      : 'border-line bg-surface hover:border-ink-subtle'
                  )}
                >
                  <span className="block text-sm font-medium text-ink">{a.label}</span>
                  <span className="mt-0.5 block text-[11px] leading-4 text-ink-muted">{a.hint}</span>
                </button>
              ))}
            </div>
          </Field>

          {audience === 'users' ? (
            <Field id="send-recipients" label="Recipients" error={errors.audience} hint="Search by name or email — select multiple.">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
                <Input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search users…"
                  className="pl-9"
                  aria-label="Search users"
                />
              </div>
              {selectedUsers.length ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selectedUsers.map((u) => (
                    <span
                      key={u.id}
                      className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
                    >
                      {userLabel(u)}
                      <button type="button" onClick={() => toggleUser(u)} aria-label={`Remove ${u.email}`} className="hover:text-ink">
                        <X className="size-3" aria-hidden />
                      </button>
                    </span>
                  ))}
                </div>
              ) : null}
              <ul className="mt-2 max-h-44 divide-y divide-line overflow-y-auto rounded-lg border border-line">
                {userQuery.isPending ? (
                  <li className="px-3 py-2.5 text-sm text-ink-muted">Searching…</li>
                ) : results.length ? (
                  results.map((u) => {
                    const selected = selectedIds.has(u.id);
                    return (
                      <li key={u.id}>
                        <button
                          type="button"
                          onClick={() => toggleUser(u)}
                          className={cn(
                            'flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors',
                            selected ? 'bg-primary/5 text-ink' : 'text-ink hover:bg-surface-2/60'
                          )}
                        >
                          <Users className="size-4 shrink-0 text-ink-subtle" aria-hidden />
                          <span className="min-w-0 flex-1 truncate">{userLabel(u)}</span>
                          {selected ? <span className="text-xs font-medium text-primary">Selected</span> : null}
                        </button>
                      </li>
                    );
                  })
                ) : (
                  <li className="px-3 py-2.5 text-sm text-ink-muted">No users found.</li>
                )}
              </ul>
            </Field>
          ) : null}

          {audience === 'course' ? (
            <Field id="send-course" label="Course" error={errors.audience} hint="Emails all enrolled students (active, pending and completed).">
              <Select value={courseId} onChange={(e) => { setCourseId(e.target.value); setErrors((er) => ({ ...er, audience: undefined })); }} aria-label="Select course">
                <option value="">Select a course…</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}

          <Field id="send-title" label="Title" error={errors.title} hint={`${v.title.length.toLocaleString('en-IN')}/${TITLE_MAX}`}>
            <Input id="send-title" value={v.title} onChange={(e) => set('title', e.target.value)} maxLength={TITLE_MAX} required />
          </Field>

          <Field id="send-body-mode" label="Message body">
            <div className="mb-2 inline-flex rounded-lg border border-line bg-surface-2/60 p-1" role="tablist" aria-label="Message format">
              {(
                [
                  { key: 'text', label: 'Plain text', icon: Type },
                  { key: 'html', label: 'HTML body', icon: Code2 },
                ] as const
              ).map((m) => (
                <button
                  key={m.key}
                  type="button"
                  role="tab"
                  aria-selected={bodyMode === m.key}
                  onClick={() => setBodyMode(m.key)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                    bodyMode === m.key ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
                  )}
                >
                  <m.icon className="size-3.5" aria-hidden />
                  {m.label}
                </button>
              ))}
            </div>
          </Field>

          {bodyMode === 'text' ? (
            <Field
              id="send-message"
              label="Message"
              error={errors.message}
              hint={`${v.message.length.toLocaleString('en-IN')}/${MESSAGE_MAX.toLocaleString('en-IN')} · plain text`}
            >
              <Textarea id="send-message" rows={8} value={v.message} onChange={(e) => set('message', e.target.value)} required />
            </Field>
          ) : (
            <>
              <Field
                id="send-html"
                label="HTML body"
                error={errors.htmlBody}
                hint={`${v.htmlBody.length.toLocaleString('en-IN')}/${HTML_MAX.toLocaleString('en-IN')} · sanitized server-side · a plain-text fallback is generated automatically`}
              >
                <Textarea id="send-html" rows={10} value={v.htmlBody} onChange={(e) => set('htmlBody', e.target.value)} className="font-mono text-[13px]" required />
              </Field>
              <Field
                id="send-message-fallback"
                label="Plain-text fallback (optional)"
                hint="Shown in text-only email clients. Leave empty to auto-generate from the HTML."
              >
                <Textarea id="send-message-fallback" rows={3} value={v.message} onChange={(e) => set('message', e.target.value)} />
              </Field>
            </>
          )}
        </form>
      </Dialog>

      <Dialog
        open={confirming}
        onClose={() => !pending && setConfirming(false)}
        title="Send this email?"
        description="This queues real emails through the configured mail transport."
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={pending}
              className="rounded-md px-3 py-1.5 text-sm font-medium text-ink-muted hover:bg-surface-2 disabled:opacity-60"
            >
              Go back
            </button>
            <button
              type="button"
              onClick={confirmSend}
              disabled={pending}
              className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
            >
              {pending ? 'Sending…' : `Send to ${recipientSummary}`}
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="rounded-lg border border-line bg-surface-2/50 px-3 py-2.5">
            <p className="text-xs text-ink-subtle">Title</p>
            <p className="mt-0.5 text-sm font-medium text-ink">{v.title}</p>
          </div>
          <div className="rounded-lg border border-line bg-surface-2/50 px-3 py-2.5">
            <p className="text-xs text-ink-subtle">Audience</p>
            <p className="mt-0.5 text-sm font-medium text-ink">
              {audienceLabel} — {recipientSummary}
            </p>
          </div>
          <div className="rounded-lg border border-line bg-surface-2/50 px-3 py-2.5">
            <p className="text-xs text-ink-subtle">Format</p>
            <p className="mt-0.5 text-sm font-medium text-ink">
              {bodyMode === 'html' ? 'HTML body (branded template)' : 'Plain text'}
            </p>
          </div>
          <p className="flex items-center gap-2 text-sm text-ink-muted">
            <Mail className="size-4" aria-hidden />
            Delivery is asynchronous — emails are queued and sent in the background.
          </p>
        </div>
      </Dialog>
    </>
  );
}
