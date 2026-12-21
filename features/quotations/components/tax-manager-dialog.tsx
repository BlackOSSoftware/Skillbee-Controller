'use client';

import { Check, Pencil, Percent, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { normalizeApiError } from '@/lib/api-error';
import { cn } from '@/lib/cn';
import { useToast } from '@/providers/toast-provider';
import type { QuoteTaxRate } from '@/types/quotations';
import { useDeleteTax, useQuoteTaxes, useSaveTax } from '../hooks';

interface Draft {
  name: string;
  rate: string;
  isDeduction: boolean;
}

const EMPTY: Draft = { name: '', rate: '', isDeduction: false };

function TaxForm({ initial, busy, onSubmit, onCancel }: { initial: Draft; busy: boolean; onSubmit: (d: Draft) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState(initial);
  const rate = Number(draft.rate);
  const valid = draft.name.trim().length > 0 && draft.rate !== '' && rate >= 0 && rate <= 100;
  return (
    <form
      className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/30 bg-primary/[0.04] p-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onSubmit(draft);
      }}
    >
      <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Tax name (e.g. CGST)" maxLength={60} className="h-9 min-w-0 flex-1" aria-label="Tax name" autoFocus />
      <div className="relative w-28">
        <Input value={draft.rate} onChange={(e) => setDraft({ ...draft, rate: e.target.value.replace(/[^\d.]/g, '') })} placeholder="Rate" inputMode="decimal" className="h-9 pr-7" aria-label="Tax rate percent" />
        <Percent className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-subtle" aria-hidden />
      </div>
      <label className="flex items-center gap-1.5 text-xs text-ink-muted">
        <input type="checkbox" checked={draft.isDeduction} onChange={(e) => setDraft({ ...draft, isDeduction: e.target.checked })} className="size-4 accent-[var(--color-primary)]" />
        Deduct from total
      </label>
      <div className="ml-auto flex gap-1.5">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel} disabled={busy}>
          <X className="size-3.5" aria-hidden />
          Cancel
        </Button>
        <Button type="submit" size="sm" loading={busy} disabled={!valid}>
          <Check className="size-3.5" aria-hidden />
          Save
        </Button>
      </div>
    </form>
  );
}

export function TaxManagerDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const taxes = useQuoteTaxes();
  const save = useSaveTax();
  const remove = useDeleteTax();
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [deleting, setDeleting] = useState<QuoteTaxRate | null>(null);

  function submit(id: string | undefined, d: Draft) {
    save.mutate(
      { id, input: { name: d.name.trim(), rate: Number(d.rate), isDeduction: d.isDeduction } },
      {
        onSuccess: (t) => {
          toast.success(id ? 'Tax rate updated' : 'Tax rate added', `${t.name} ${t.rate}%`);
          setEditing(null);
        },
        onError: (err) => toast.error('Could not save tax rate', normalizeApiError(err).message),
      }
    );
  }

  function toggle(t: QuoteTaxRate) {
    save.mutate(
      { id: t.id, input: { isActive: !t.isActive } },
      { onError: (err) => toast.error('Could not update tax rate', normalizeApiError(err).message) }
    );
  }

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        size="md"
        title="Manage tax rates"
        description="Rates available on quote line items (up to 2 per line). Existing quotes keep the rate they were saved with."
        footer={
          <Button variant="secondary" onClick={onClose}>
            Done
          </Button>
        }
      >
        {taxes.isError ? (
          <ErrorState error={taxes.error} onRetry={() => taxes.refetch()} compact />
        ) : (
          <div className="space-y-2">
            {taxes.isPending
              ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full rounded-lg" />)
              : taxes.data.map((t) =>
                  editing === t.id ? (
                    <TaxForm key={t.id} initial={{ name: t.name, rate: String(t.rate), isDeduction: t.isDeduction }} busy={save.isPending} onSubmit={(d) => submit(t.id, d)} onCancel={() => setEditing(null)} />
                  ) : (
                    <div key={t.id} className={cn('flex items-center gap-3 rounded-lg border border-line/70 px-3 py-2.5 transition-colors hover:bg-surface-2/50', !t.isActive && 'opacity-60')}>
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-primary/15 to-primary/5 text-[13px] font-bold tabular-nums text-primary">{t.rate}%</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">{t.name}</p>
                        <div className="mt-0.5 flex flex-wrap gap-1">
                          {t.isDeduction ? <Badge tone="warning">Deducted from total</Badge> : <Badge tone="neutral">Added to total</Badge>}
                          {!t.isActive ? <Badge tone="danger">Disabled</Badge> : null}
                        </div>
                      </div>
                      <label className="flex items-center gap-1.5 text-xs text-ink-muted" title={t.isActive ? 'Disable for new quotes' : 'Enable for new quotes'}>
                        <input type="checkbox" checked={t.isActive} onChange={() => toggle(t)} className="size-4 accent-[var(--color-primary)]" aria-label={`${t.name} active`} />
                        Active
                      </label>
                      <button type="button" onClick={() => setEditing(t.id)} className="rounded-md p-1.5 text-ink-subtle hover:bg-surface-2 hover:text-ink" aria-label={`Edit ${t.name}`}>
                        <Pencil className="size-4" />
                      </button>
                      <button type="button" onClick={() => setDeleting(t)} className="rounded-md p-1.5 text-ink-subtle hover:bg-danger/10 hover:text-danger" aria-label={`Delete ${t.name}`}>
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  )
                )}
            {editing === 'new' ? (
              <TaxForm initial={EMPTY} busy={save.isPending} onSubmit={(d) => submit(undefined, d)} onCancel={() => setEditing(null)} />
            ) : (
              <button
                type="button"
                onClick={() => setEditing('new')}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-field-border px-3 py-2.5 text-sm font-medium text-primary transition-colors hover:border-primary hover:bg-primary/5"
              >
                <Plus className="size-4" aria-hidden />
                Add tax rate
              </button>
            )}
          </div>
        )}
      </Dialog>
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete tax rate?"
        description={
          <>
            <strong className="text-ink">{deleting?.name} {deleting?.rate}%</strong> will no longer be selectable. Quotes already using it keep their saved amounts.
          </>
        }
        confirmLabel="Delete"
        loading={remove.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() =>
          deleting &&
          remove.mutate(deleting.id, {
            onSuccess: () => {
              toast.success('Tax rate deleted');
              setDeleting(null);
            },
            onError: (err) => toast.error('Could not delete tax rate', normalizeApiError(err).message),
          })
        }
      />
    </>
  );
}
