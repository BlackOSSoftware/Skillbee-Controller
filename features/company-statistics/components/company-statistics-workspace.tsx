'use client';

import { useEffect, useState } from 'react';
import { BarChart3, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/input';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { useToast } from '@/providers/toast-provider';
import { normalizeApiError } from '@/lib/api-error';
import { formatDateTime } from '@/features/assignments/display';
import { useCompanyStatisticsAdmin, useUpdateCompanyStatistics } from '../hooks';
import type { UpdateCompanyStatisticsInput } from '@/types/company-statistics';

const FIELDS: { key: keyof UpdateCompanyStatisticsInput; label: string; description: string }[] = [
  { key: 'yearsInBusiness', label: 'Years in Business', description: 'Completed years since founding. Manually managed — not auto-calculated.' },
  { key: 'students', label: 'Total Students', description: 'Total learners enrolled across the platform.' },
  { key: 'placements', label: 'Total Placements', description: 'Candidates placed through SkillBee support.' },
  { key: 'lecturers', label: 'Lecturers', description: 'Active instructors and trainers.' },
  { key: 'staff', label: 'Staff Members', description: 'Internal team members.' },
  { key: 'courses', label: 'Total Courses', description: 'Published courses on the platform.' },
];

function toForm(stats: UpdateCompanyStatisticsInput): Record<keyof UpdateCompanyStatisticsInput, string> {
  return {
    yearsInBusiness: String(stats.yearsInBusiness),
    students: String(stats.students),
    placements: String(stats.placements),
    lecturers: String(stats.lecturers),
    staff: String(stats.staff),
    courses: String(stats.courses),
  };
}

export function CompanyStatisticsWorkspace() {
  const toast = useToast();
  const query = useCompanyStatisticsAdmin();
  const update = useUpdateCompanyStatistics();
  const [form, setForm] = useState<Record<keyof UpdateCompanyStatisticsInput, string> | null>(null);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (query.data && !form) {
      setForm(toForm(query.data));
    }
  }, [query.data, form]);

  const stats = query.data;
  const dirty = Boolean(form && stats && FIELDS.some((f) => form[f.key] !== String(stats[f.key])));

  function setValue(key: keyof UpdateCompanyStatisticsInput, value: string) {
    setTouched(true);
    setForm((current) => (current ? { ...current, [key]: value } : current));
  }

  function validate(): UpdateCompanyStatisticsInput | null {
    if (!form) return null;
    const parsed: Partial<UpdateCompanyStatisticsInput> = {};
    for (const field of FIELDS) {
      const raw = form[field.key].trim();
      const num = Number(raw);
      if (raw === '' || !Number.isInteger(num) || num < 0 || num > 1000000) {
        toast.error('Invalid value', `${field.label} must be a whole number between 0 and 1,000,000.`);
        return null;
      }
      parsed[field.key] = num;
    }
    return parsed as UpdateCompanyStatisticsInput;
  }

  function save() {
    const input = validate();
    if (!input) return;
    update.mutate(input, {
      onSuccess: (data) => {
        setForm(toForm(data));
        setTouched(false);
        toast.success('Statistics updated', 'The public Why SkillBee page will show the new values shortly.');
      },
      onError: (error) => toast.error('Update failed', normalizeApiError(error).message),
    });
  }

  if (query.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (query.isError || !stats || !form) {
    return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  }

  const updatedByName =
    stats.updatedBy && typeof stats.updatedBy === 'object'
      ? [stats.updatedBy.firstName, stats.updatedBy.lastName].filter(Boolean).join(' ') || stats.updatedBy.email || 'Unknown'
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold text-ink">
            <BarChart3 className="size-5 text-primary" aria-hidden />
            Company Statistics
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Manage the public statistics displayed on the Why SkillBee page.
          </p>
        </div>
        <div className="text-right text-xs text-ink-subtle">
          {stats.updatedAt ? <p>Last updated {formatDateTime(stats.updatedAt)}</p> : null}
          {updatedByName ? <p>by {updatedByName}</p> : null}
        </div>
      </div>

      <Card className="p-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FIELDS.map((field) => (
            <Field key={field.key} id={`stat-${field.key}`} label={field.label} hint={field.description}>
              <Input
                id={`stat-${field.key}`}
                type="number"
                min={0}
                max={1000000}
                step={1}
                inputMode="numeric"
                value={form[field.key]}
                onChange={(e) => setValue(field.key, e.target.value)}
                aria-label={field.label}
              />
            </Field>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
          <p className="text-xs text-ink-subtle">
            {dirty || touched ? 'You have unsaved changes.' : 'All values are saved.'}
          </p>
          <Button onClick={save} loading={update.isPending} disabled={update.isPending || !dirty}>
            <Save className="size-4" aria-hidden />
            Save Changes
          </Button>
        </div>
      </Card>
    </div>
  );
}
