'use client';

import { BookOpen, Check, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { cn } from '@/lib/cn';
import type { QuoteCourseOption } from '@/types/quotations';
import { formatInr } from '../display';
import { useQuoteCourses } from '../hooks';

interface CoursePickerDialogProps {
  open: boolean;
  /** Courses already on the quote are marked but can be added again. */
  existing: string[];
  onClose: () => void;
  onAdd: (courses: QuoteCourseOption[]) => void;
}

export function CoursePickerDialog({ open, existing, onClose, onAdd }: CoursePickerDialogProps) {
  const courses = useQuoteCourses();
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState<string[]>([]);

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    const all = courses.data ?? [];
    return term ? all.filter((c) => c.title.toLowerCase().includes(term)) : all;
  }, [courses.data, search]);

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  function confirm() {
    const byId = new Map((courses.data ?? []).map((c) => [c.id, c]));
    onAdd(picked.map((id) => byId.get(id)).filter((c): c is QuoteCourseOption => Boolean(c)));
    setPicked([]);
    setSearch('');
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="md"
      title="Add products or services"
      description="Pick one or more courses. Price and description can be adjusted on the quote."
      toolbar={
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
          <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search courses" className="pl-9" aria-label="Search courses" autoFocus />
        </div>
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={confirm} disabled={!picked.length}>
            Add {picked.length ? `${picked.length} ` : ''}
            {picked.length === 1 ? 'item' : 'items'}
          </Button>
        </>
      }
    >
      {courses.isError ? (
        <ErrorState error={courses.error} onRetry={() => courses.refetch()} compact />
      ) : courses.isPending ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : !rows.length ? (
        <EmptyState icon={<BookOpen className="size-5" aria-hidden />} title="No courses found" description="Try another search, or add a custom line item instead." />
      ) : (
        <ul className="space-y-1.5" role="listbox" aria-multiselectable="true" aria-label="Courses">
          {rows.map((c) => {
            const on = picked.includes(c.id);
            return (
              <li key={c.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={on}
                  onClick={() => toggle(c.id)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors',
                    on ? 'border-primary/50 bg-primary/[0.06]' : 'border-line/70 hover:bg-surface-2/60'
                  )}
                >
                  <span className={cn('flex size-5 shrink-0 items-center justify-center rounded-md border', on ? 'border-primary bg-primary text-primary-fg' : 'border-field-border bg-field')}>
                    {on ? <Check className="size-3.5" strokeWidth={3} aria-hidden /> : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{c.title}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-1.5">
                      {c.courseType ? <Badge tone="neutral">{c.courseType.replace(/[_-]+/g, ' ')}</Badge> : null}
                      {c.status !== 'published' ? <Badge tone="warning">{c.status}</Badge> : null}
                      {existing.includes(c.id) ? <Badge tone="brand">On quote</Badge> : null}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-sm font-semibold tabular-nums text-ink">{formatInr(c.price)}</span>
                    {c.regularPrice > c.price ? <span className="block text-[11px] tabular-nums text-ink-subtle line-through">{formatInr(c.regularPrice)}</span> : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Dialog>
  );
}
