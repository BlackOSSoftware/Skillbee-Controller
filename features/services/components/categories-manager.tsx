'use client';

import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { useToast } from '@/providers/toast-provider';
import { normalizeApiError } from '@/lib/api-error';
import {
  useCreateCategory,
  useDeleteCategory,
  useServiceCategories,
  useUpdateCategory,
} from '../hooks';
import type { ServiceCategory } from '@/types/services';
import type { CategoryInput } from '@/services/services.service';

interface CategoryForm {
  name: string;
  slug: string;
  description: string;
  icon: string;
  status: 'active' | 'inactive';
  displayOrder: number;
}

const EMPTY: CategoryForm = { name: '', slug: '', description: '', icon: '', status: 'active', displayOrder: 0 };

export function CategoriesManager() {
  const toast = useToast();
  const query = useServiceCategories();
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const deleteMutation = useDeleteCategory();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceCategory | null>(null);
  const [form, setForm] = useState<CategoryForm>(EMPTY);
  const [deleteTarget, setDeleteTarget] = useState<ServiceCategory | null>(null);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setDialogOpen(true);
  }

  function openEdit(cat: ServiceCategory) {
    setEditing(cat);
    setForm({
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      icon: cat.icon,
      status: cat.status,
      displayOrder: cat.displayOrder,
    });
    setDialogOpen(true);
  }

  async function handleSave() {
    if (!form.name.trim()) {
      toast.error('Category name is required.');
      return;
    }
    const input: CategoryInput = {
      name: form.name,
      slug: form.slug || undefined,
      description: form.description,
      icon: form.icon,
      status: form.status,
      displayOrder: form.displayOrder,
    };
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, input });
        toast.success('Category updated.');
      } else {
        await createMutation.mutateAsync(input);
        toast.success('Category created.');
      }
      setDialogOpen(false);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast.success('Category deleted.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  }

  const busy = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-ink">Service Categories</h1>
          <p className="mt-1 text-sm text-ink-muted">Group services for filtering on the public website.</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="size-4" aria-hidden />
          Add Category
        </Button>
      </div>

      <Card className="overflow-hidden">
        {query.isLoading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        ) : !query.data || query.data.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <p className="text-sm font-medium text-ink">No categories yet</p>
            <p className="mt-1 text-xs text-ink-muted">Categories are optional — services work without them.</p>
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wide text-ink-subtle">
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Slug</th>
                <th className="px-4 py-3 font-medium">Services</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Order</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {query.data.map((cat) => (
                <tr key={cat.id} className="border-b border-line/60 last:border-0 hover:bg-surface-2/40">
                  <td className="px-4 py-3 font-medium text-ink">{cat.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-ink-muted">{cat.slug}</td>
                  <td className="px-4 py-3 text-ink-muted">{cat.servicesCount}</td>
                  <td className="px-4 py-3">
                    <Badge tone={cat.status === 'active' ? 'success' : 'neutral'}>{cat.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-ink-muted">{cat.displayOrder}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button type="button" onClick={() => openEdit(cat)} className="rounded-md p-1.5 text-ink-subtle hover:bg-surface-2 hover:text-ink" aria-label={`Edit ${cat.name}`}>
                        <Pencil className="size-4" aria-hidden />
                      </button>
                      <button type="button" onClick={() => setDeleteTarget(cat)} className="rounded-md p-1.5 text-ink-subtle hover:bg-surface-2 hover:text-danger" aria-label={`Delete ${cat.name}`}>
                        <Trash2 className="size-4" aria-hidden />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={editing ? 'Edit category' : 'Add category'}
        size="md"
        busy={busy}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialogOpen(false)} disabled={busy}>Cancel</Button>
            <Button onClick={handleSave} loading={busy}>{editing ? 'Save changes' : 'Create category'}</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="cat-name" label="Name" required>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={120} />
          </Field>
          <Field id="cat-slug" label="Slug" hint="Auto-generated from name if empty.">
            <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
          </Field>
          <div className="sm:col-span-2">
            <Field id="cat-desc" label="Description">
              <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={500} />
            </Field>
          </div>
          <Field id="cat-icon" label="Icon name (optional)">
            <Input value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} placeholder="briefcase" maxLength={80} />
          </Field>
          <Field id="cat-status" label="Status">
            <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as 'active' | 'inactive' })}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
          </Field>
          <Field id="cat-order" label="Display order">
            <Input type="number" min={0} value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })} />
          </Field>
        </div>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete category?"
        description={
          deleteTarget
            ? `"${deleteTarget.name}" will be removed. Categories in use by services cannot be deleted.`
            : ''
        }
        confirmLabel="Delete"
        loading={deleteMutation.isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
