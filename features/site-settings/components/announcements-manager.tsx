'use client';

import { Megaphone, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/input';
import { EmptyState, Skeleton } from '@/components/ui/states';
import { normalizeApiError } from '@/lib/api-error';
import { cn } from '@/lib/cn';
import { useToast } from '@/providers/toast-provider';
import type { Announcement, CreateAnnouncementInput } from '@/types/announcements';
import {
  useAnnouncementsList,
  useCreateAnnouncement,
  useDeleteAnnouncement,
  useUpdateAnnouncement,
} from '../hooks-announcements';

const MESSAGE_MAX = 500;
const LINK_MAX = 500;

interface FormState {
  message: string;
  link: string;
  isActive: boolean;
}

function toForm(item?: Announcement | null): FormState {
  return {
    message: item?.message ?? '',
    link: item?.link ?? '',
    isActive: item?.isActive ?? true,
  };
}

function AnnouncementFormDialog({
  open,
  item,
  onClose,
}: {
  open: boolean;
  item: Announcement | null;
  onClose: () => void;
}) {
  const toast = useToast();
  const create = useCreateAnnouncement();
  const update = useUpdateAnnouncement();
  const [v, setV] = useState<FormState>(() => toForm(item));
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const pending = create.isPending || update.isPending;
  const isEdit = Boolean(item);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setV((s) => ({ ...s, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function validate(): boolean {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (v.message.trim().length < 3) next.message = 'Message must be at least 3 characters.';
    else if (v.message.trim().length > MESSAGE_MAX) next.message = `Message must be ${MESSAGE_MAX} characters or less.`;
    const link = v.link.trim();
    if (link && !/^https?:\/\//i.test(link)) next.link = 'Must start with http:// or https://.';
    else if (link.length > LINK_MAX) next.link = `Link must be ${LINK_MAX} characters or less.`;
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!validate() || pending) return;
    const input: CreateAnnouncementInput = {
      message: v.message.trim(),
      link: v.link.trim() || undefined,
      isActive: v.isActive,
    };
    const onError = (err: unknown) => toast.error('Could not save announcement', normalizeApiError(err).message);
    if (isEdit && item) {
      update.mutate(
        { id: item.id, input },
        {
          onSuccess: () => {
            toast.success('Announcement updated');
            onClose();
          },
          onError,
        }
      );
    } else {
      create.mutate(input, {
        onSuccess: () => {
          toast.success('Announcement created', 'It appears on the public site when active.');
          onClose();
        },
        onError,
      });
    }
  }

  return (
    <Dialog
      open={open}
      onClose={() => !pending && onClose()}
      title={isEdit ? 'Edit announcement' : 'New announcement'}
      description="Shown in the rotating announcement bar on the public website."
      size="md"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" form="announcement-form" disabled={pending}>
            {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Create announcement'}
          </Button>
        </div>
      }
    >
      <form id="announcement-form" onSubmit={submit} className="space-y-4" noValidate>
        <Field
          id="announcement-message"
          label="Message"
          error={errors.message}
          hint={`${v.message.trim().length.toLocaleString('en-IN')}/${MESSAGE_MAX}`}
        >
          <Textarea
            id="announcement-message"
            rows={3}
            value={v.message}
            onChange={(e) => set('message', e.target.value)}
            maxLength={MESSAGE_MAX}
            placeholder="e.g. New batch starting soon — enroll now!"
            required
          />
        </Field>
        <Field id="announcement-link" label="Link (optional)" error={errors.link} hint="Announcement text becomes clickable when a link is set.">
          <Input
            id="announcement-link"
            value={v.link}
            onChange={(e) => set('link', e.target.value)}
            placeholder="https://…"
            maxLength={LINK_MAX}
            inputMode="url"
          />
        </Field>
        <label className="flex items-end gap-2 pb-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={v.isActive}
            onChange={(e) => set('isActive', e.target.checked)}
            className="size-4 rounded border-line text-primary focus:ring-primary"
          />
          Active (visible on site)
        </label>
      </form>
    </Dialog>
  );
}

export function AnnouncementsManager() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const list = useAnnouncementsList({ page, limit });
  const update = useUpdateAnnouncement();
  const remove = useDeleteAnnouncement();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);

  const rows = list.data?.data ?? [];
  const pagination = list.data?.pagination;

  function toggleActive(item: Announcement) {
    update.mutate(
      { id: item.id, input: { isActive: !item.isActive } },
      {
        onSuccess: () => toast.success(item.isActive ? 'Announcement deactivated' : 'Announcement activated'),
        onError: (err) => toast.error('Could not update announcement', normalizeApiError(err).message),
      }
    );
  }

  function confirmDelete() {
    if (!deleteTarget || remove.isPending) return;
    remove.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success('Announcement deleted');
        setDeleteTarget(null);
      },
      onError: (err) => toast.error('Could not delete announcement', normalizeApiError(err).message),
    });
  }

  return (
    <Card className="space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Megaphone className="size-4 text-primary" aria-hidden /> Announcements
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Rotating announcement bar on the public website. Active announcements are shown in display order.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => list.refetch()}
            disabled={list.isFetching}
          >
            <RefreshCw className={cn('size-3.5', list.isFetching && 'animate-spin')} aria-hidden />
            Refresh
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="size-4" aria-hidden />
            New announcement
          </Button>
        </div>
      </div>

      {list.isPending ? (
        <div className="space-y-2">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : list.isError ? (
        <p className="rounded-lg border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger" role="alert">
          {normalizeApiError(list.error).message}
        </p>
      ) : rows.length === 0 ? (
        <EmptyState
          title="No announcements yet"
          description="Create your first announcement to show it in the website's announcement bar."
        />
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line">
          {rows.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">{item.message}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-ink-subtle">
                  {item.link ? <span className="truncate">{item.link}</span> : null}
                </p>
              </div>
              <span
                className={cn(
                  'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold',
                  item.isActive ? 'bg-teal-500/10 text-teal-700' : 'bg-surface-2 text-ink-subtle'
                )}
              >
                {item.isActive ? 'Active' : 'Inactive'}
              </span>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleActive(item)}
                  disabled={update.isPending}
                >
                  {item.isActive ? 'Deactivate' : 'Activate'}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditing(item);
                    setFormOpen(true);
                  }}
                >
                  <Pencil className="size-3.5" aria-hidden />
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleteTarget(item)}
                  disabled={remove.isPending}
                >
                  <Trash2 className="size-3.5 text-danger" aria-hidden />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {pagination && pagination.totalPages > 1 ? (
        <div className="flex items-center justify-between text-xs text-ink-muted">
          <span>
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
          </span>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" size="sm" disabled={!pagination.hasPreviousPage} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <Button type="button" variant="secondary" size="sm" disabled={!pagination.hasNextPage} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      ) : null}

      <AnnouncementFormDialog
        key={formOpen ? (editing?.id ?? 'new') : 'closed'}
        open={formOpen}
        item={editing}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete announcement?"
        description={deleteTarget ? `"${deleteTarget.message}" will be removed from the public website.` : ''}
        confirmLabel="Delete"
        loading={remove.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Card>
  );
}
