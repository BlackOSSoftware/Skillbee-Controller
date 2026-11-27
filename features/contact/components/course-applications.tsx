'use client';

import { Download, Eye, Search, UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { formatDate, titleCase } from '@/lib/format';
import { useToast } from '@/providers/toast-provider';
import { useCoursesList } from '@/features/courses/hooks';
import { liveApplicationsService } from '@/services/live-applications.service';
import {
  APPLICATION_TYPE_LABEL,
  LIVE_APPLICATION_STATUSES,
  type ApplicationType,
  type LiveApplicationStatus,
  type LiveCourseApplication,
} from '@/types/live-applications';
import {
  useConvertLiveApplication,
  useLiveApplicationDetail,
  useLiveApplicationList,
  useUpdateLiveApplicationRemarks,
  useUpdateLiveApplicationStatus,
} from '@/features/live-applications/hooks';

const PAGE_SIZES = [10, 20, 50];

const STATUS_TONES: Record<LiveApplicationStatus, 'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'brand'> = {
  PENDING: 'warning',
  UNDER_REVIEW: 'info',
  CONTACTED: 'brand',
  APPROVED: 'success',
  REJECTED: 'danger',
  CONVERTED: 'neutral',
};

const REVIEWABLE_STATUSES: LiveApplicationStatus[] = [
  'PENDING',
  'UNDER_REVIEW',
  'CONTACTED',
  'APPROVED',
  'REJECTED',
];

function statusLabel(status: LiveApplicationStatus): string {
  return status === 'UNDER_REVIEW' ? 'Under review' : titleCase(status.toLowerCase());
}

function courseTitle(app: LiveCourseApplication): string {
  const course = app.liveCourse;
  if (course && typeof course === 'object') return course.title;
  return '—';
}

function typeOf(app: LiveCourseApplication): ApplicationType {
  return app.applicationType === 'PRERECORDED' ? 'PRERECORDED' : 'LIVE_SESSION';
}

/** Courses eligible for the active application-type tab. */
function useCourseOptions(applicationType?: ApplicationType) {
  const courses = useCoursesList({ page: 1, limit: 100 });
  return useMemo(() => {
    const rows = courses.data?.data ?? [];
    if (!applicationType) return rows;
    if (applicationType === 'LIVE_SESSION') {
      return rows.filter((c) => c.courseType === 'LIVE_SESSION');
    }
    return rows.filter((c) => c.courseType === 'PRE_RECORDED' || c.courseType === 'FREE');
  }, [courses.data, applicationType]);
}

export function CourseApplications({ applicationType }: { applicationType?: ApplicationType }) {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<LiveApplicationStatus | ''>('');
  const [courseId, setCourseId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [exporting, setExporting] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const debouncedSearch = useDebouncedValue(search.trim(), 400);

  const courseOptions = useCourseOptions(applicationType);

  const params = {
    page,
    limit,
    search: debouncedSearch || undefined,
    status: status || undefined,
    applicationType: applicationType || undefined,
    liveCourse: courseId || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  };
  const list = useLiveApplicationList(params);
  const detail = useLiveApplicationDetail(selectedId);
  const updateStatus = useUpdateLiveApplicationStatus();
  const updateRemarks = useUpdateLiveApplicationRemarks();
  const convert = useConvertLiveApplication();

  const rows = list.data?.data ?? [];
  const filtersActive = Boolean(
    debouncedSearch || status || courseId || startDate || endDate || applicationType
  );

  function resetFilters() {
    setSearch('');
    setStatus('');
    setCourseId('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  }

  async function handleExport() {
    setExporting(true);
    try {
      const blob = await liveApplicationsService.exportCsv(params);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `course-applications-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error('Export failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setExporting(false);
    }
  }

  const app = detail.data;
  const busy = updateStatus.isPending || updateRemarks.isPending || convert.isPending;
  const typeLabel = applicationType ? APPLICATION_TYPE_LABEL[applicationType] : 'Course';

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-ink">
            {applicationType ? `${typeLabel} applications` : 'All course applications'}
          </h2>
          <p className="text-xs text-ink-muted">
            Live session and prerecorded course applications submitted from the website.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={handleExport} loading={exporting}>
          <Download className="size-4" aria-hidden />
          Export CSV
        </Button>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
            <Input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, WhatsApp, company, city or reference"
              className="pl-9"
              aria-label="Search applications"
            />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex lg:flex-wrap">
            <Select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as LiveApplicationStatus | '');
                setPage(1);
              }}
              className="lg:w-40"
              aria-label="Filter by status"
            >
              <option value="">All statuses</option>
              {LIVE_APPLICATION_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {statusLabel(s)}
                </option>
              ))}
            </Select>
            <Select
              value={courseId}
              onChange={(e) => {
                setCourseId(e.target.value);
                setPage(1);
              }}
              className="lg:w-56"
              aria-label="Filter by course"
            >
              <option value="">All courses</option>
              {courseOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </Select>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              aria-label="From date"
              title="From date"
              className="lg:w-40"
            />
            <Input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              aria-label="To date"
              title="To date"
              className="lg:w-40"
            />
            {filtersActive ? (
              <Button variant="ghost" onClick={resetFilters}>
                Clear
              </Button>
            ) : null}
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {list.isPending ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : list.isError ? (
          <div className="p-4">
            <ErrorState error={list.error} onRetry={() => list.refetch()} />
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<UserPlus className="size-5" aria-hidden />}
            title={filtersActive ? 'No applications match these filters' : 'No applications yet'}
            description={
              filtersActive
                ? 'Try adjusting the search or filters.'
                : 'Course applications submitted from the website will appear here.'
            }
            action={filtersActive ? <Button onClick={resetFilters}>Clear filters</Button> : undefined}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-surface-2/60 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                  <tr>
                    <th scope="col" className="py-3 pl-4 pr-3 sm:pl-5">Applicant</th>
                    <th scope="col" className="px-3 py-3">Type</th>
                    <th scope="col" className="px-3 py-3">Course</th>
                    <th scope="col" className="hidden px-3 py-3 md:table-cell">Company / City</th>
                    <th scope="col" className="px-3 py-3">Status</th>
                    <th scope="col" className="hidden px-3 py-3 lg:table-cell">Submitted</th>
                    <th scope="col" className="py-3 pl-3 pr-4 text-right sm:pr-5">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((a) => (
                    <tr key={a.id} className="transition-colors hover:bg-surface-2/50">
                      <td className="py-3 pl-4 pr-3 sm:pl-5">
                        <button type="button" onClick={() => setSelectedId(a.id)} className="text-left">
                          <span className="block font-semibold text-ink hover:text-primary">{a.name}</span>
                          <span className="block text-xs text-ink-muted">
                            {a.applicationReference} · {a.email}
                          </span>
                        </button>
                      </td>
                      <td className="px-3 py-3">
                        <Badge tone={typeOf(a) === 'LIVE_SESSION' ? 'info' : 'brand'}>
                          {APPLICATION_TYPE_LABEL[typeOf(a)]}
                        </Badge>
                      </td>
                      <td className="px-3 py-3">
                        <span className="block max-w-56 truncate text-ink">{courseTitle(a)}</span>
                        <span className="block text-xs text-ink-subtle">{a.courseInterested}</span>
                      </td>
                      <td className="hidden px-3 py-3 md:table-cell">
                        <span className="block text-xs text-ink">{a.currentCompany || '—'}</span>
                        <span className="block text-xs text-ink-subtle">{a.currentCity}</span>
                      </td>
                      <td className="px-3 py-3">
                        <Badge tone={STATUS_TONES[a.status]}>{statusLabel(a.status)}</Badge>
                      </td>
                      <td className="hidden px-3 py-3 text-xs text-ink-muted lg:table-cell">
                        {a.createdAt ? formatDate(a.createdAt) : '—'}
                      </td>
                      <td className="py-3 pl-3 pr-4 text-right sm:pr-5">
                        <Button variant="secondary" size="sm" onClick={() => setSelectedId(a.id)}>
                          <Eye className="size-4" aria-hidden />
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              meta={list.data?.pagination}
              onPageChange={setPage}
              disabled={list.isFetching}
              pageSizeOptions={PAGE_SIZES}
              onPageSizeChange={(size) => {
                setLimit(size);
                setPage(1);
              }}
            />
          </>
        )}
      </Card>

      <Dialog
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        busy={busy}
        size="lg"
        title={app ? `Application ${app.applicationReference}` : 'Application'}
        description={app ? `${app.name} · ${courseTitle(app)}` : undefined}
        footer={
          app ? (
            <>
              <Button variant="secondary" onClick={() => setSelectedId(null)} disabled={busy}>
                Close
              </Button>
              {app.status === 'APPROVED' && !app.convertedEnrollment ? (
                <Button
                  onClick={() =>
                    convert.mutate(app.id, {
                      onSuccess: (result) => {
                        toast.success(
                          result.alreadyConverted ? 'Already converted' : 'Enrollment created',
                          result.alreadyConverted
                            ? 'This application was already converted.'
                            : 'A pending enrollment was created. Activate it from Enrollments after confirming payment.'
                        );
                      },
                      onError: (error) => {
                        toast.error('Conversion failed', error instanceof Error ? error.message : 'Please try again.');
                      },
                    })
                  }
                  loading={convert.isPending}
                >
                  Convert to enrollment
                </Button>
              ) : null}
            </>
          ) : undefined
        }
      >
        {detail.isPending ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : detail.isError || !app ? (
          <ErrorState error={detail.error} onRetry={() => detail.refetch()} />
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field id="ca-type" label="Application type">
                <Input id="ca-type" value={APPLICATION_TYPE_LABEL[typeOf(app)]} readOnly />
              </Field>
              <Field id="ca-name" label="Name">
                <Input id="ca-name" value={app.name} readOnly />
              </Field>
              <Field id="ca-email" label="Email">
                <Input id="ca-email" value={app.email} readOnly />
              </Field>
              <Field id="ca-whatsapp" label="WhatsApp number">
                <Input id="ca-whatsapp" value={app.whatsappNumber} readOnly />
              </Field>
              <Field id="ca-company" label="Current company">
                <Input id="ca-company" value={app.currentCompany || '—'} readOnly />
              </Field>
              <Field id="ca-city" label="Current city">
                <Input id="ca-city" value={app.currentCity} readOnly />
              </Field>
              <Field id="ca-course" label="Course interested">
                <Input id="ca-course" value={app.courseInterested} readOnly />
              </Field>
              <Field id="ca-livecourse" label="Course">
                <Input id="ca-livecourse" value={courseTitle(app)} readOnly />
              </Field>
              <Field id="ca-referral" label="How did you hear about us?">
                <Input id="ca-referral" value={app.referralSource} readOnly />
              </Field>
              <Field id="ca-submitted" label="Application date">
                <Input id="ca-submitted" value={app.createdAt ? formatDate(app.createdAt) : '—'} readOnly />
              </Field>
            </div>

            {app.comment ? (
              <Field id="ca-comment" label="Comment">
                <Textarea id="ca-comment" value={app.comment} readOnly rows={3} />
              </Field>
            ) : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field id="ca-status" label="Status">
                <Select
                  id="ca-status"
                  value={app.status}
                  disabled={busy || app.status === 'CONVERTED'}
                  onChange={(e) =>
                    updateStatus.mutate(
                      { id: app.id, input: { status: e.target.value as LiveApplicationStatus } },
                      {
                        onSuccess: () => toast.success('Status updated'),
                        onError: (error) =>
                          toast.error('Update failed', error instanceof Error ? error.message : 'Please try again.'),
                      }
                    )
                  }
                >
                  {app.status === 'CONVERTED' ? (
                    <option value="CONVERTED">Converted</option>
                  ) : (
                    REVIEWABLE_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {statusLabel(s)}
                      </option>
                    ))
                  )}
                </Select>
              </Field>
              <Field id="ca-remarks" label="Admin remarks">
                <Input
                  id="ca-remarks"
                  defaultValue={app.adminRemarks ?? ''}
                  placeholder="Internal notes…"
                  aria-label="Admin remarks"
                  onBlur={(e) => {
                    const value = e.target.value;
                    if (value !== (app.adminRemarks ?? '')) {
                      updateRemarks.mutate(
                        { id: app.id, input: { adminRemarks: value } },
                        {
                          onSuccess: () => toast.success('Remarks saved'),
                          onError: (error) =>
                            toast.error('Save failed', error instanceof Error ? error.message : 'Please try again.'),
                        }
                      );
                    }
                  }}
                />
              </Field>
            </div>

            {app.convertedEnrollment ? (
              <p className="rounded-lg border border-line bg-surface-2 px-3 py-2 text-xs text-ink-muted">
                Converted to enrollment <span className="font-mono">{app.convertedEnrollment}</span>. Activate or
                manage it from the Enrollments page.
              </p>
            ) : null}
          </div>
        )}
      </Dialog>
    </div>
  );
}
