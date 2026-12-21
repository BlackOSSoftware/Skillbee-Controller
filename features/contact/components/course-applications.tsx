'use client';

import { CalendarClock, Download, Eye, Search, UserPlus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { formatDate, titleCase } from '@/lib/format';
import { normalizeApiError } from '@/lib/api-error';
import { useToast } from '@/providers/toast-provider';
import { formatDateTime } from '@/features/assignments/display';
import { useCoursesList } from '@/features/courses/hooks';
import {
  buildEnquiryEmailTemplates,
  OutreachActionButtons,
  QuickEmailDialog,
} from '@/components/outreach/quick-email-dialog';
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
  useSetApplicationFollowUp,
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

function toLocalInputValue(value: string | null | undefined): string {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function followUpBadgeState(app: LiveCourseApplication): 'none' | 'due' | 'scheduled' | 'notified' {
  if (!app.followUpAt) return 'none';
  if (app.followUpNotifiedAt) return 'notified';
  return new Date(app.followUpAt).getTime() <= Date.now() ? 'due' : 'scheduled';
}

function ApplicationFollowUpBadge({ app }: { app: LiveCourseApplication }) {
  const state = followUpBadgeState(app);
  if (state === 'none') return null;
  if (state === 'due') {
    return (
      <span title={app.followUpNote || undefined}>
        <Badge tone="danger">
          <CalendarClock className="mr-1 size-3" aria-hidden />
          Follow-up due
        </Badge>
      </span>
    );
  }
  if (state === 'scheduled') {
    return (
      <span title={app.followUpNote || undefined}>
        <Badge tone="warning">
          <CalendarClock className="mr-1 size-3" aria-hidden />
          Follow-up {formatDate(app.followUpAt as string)}
        </Badge>
      </span>
    );
  }
  return (
    <span title="Follow-up notification already sent">
      <Badge tone="neutral">Follow-up sent</Badge>
    </span>
  );
}

function ApplicationFollowUpSection({ app }: { app: LiveCourseApplication }) {
  const toast = useToast();
  const setFollowUp = useSetApplicationFollowUp();
  const [when, setWhen] = useState(() => toLocalInputValue(app.followUpAt));
  const [note, setNote] = useState(app.followUpNote || '');

  useEffect(() => {
    setWhen(toLocalInputValue(app.followUpAt));
    setNote(app.followUpNote || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.id, app.followUpAt, app.followUpNotifiedAt]);

  const scheduled = Boolean(app.followUpAt);
  const notified = Boolean(app.followUpNotifiedAt);

  function save() {
    if (!when) {
      toast.error('Pick a date and time', 'Choose when the follow-up reminder should fire.');
      return;
    }
    setFollowUp.mutate(
      { id: app.id, input: { followUpAt: new Date(when).toISOString(), note: note.trim() || undefined } },
      {
        onSuccess: () => toast.success('Follow-up scheduled', 'Admins will be notified when it is due.'),
        onError: (e) => toast.error('Could not schedule follow-up', normalizeApiError(e).message),
      }
    );
  }

  function clear() {
    setFollowUp.mutate(
      { id: app.id, input: { followUpAt: null } },
      {
        onSuccess: () => {
          setWhen('');
          setNote('');
          toast.success('Follow-up cleared');
        },
        onError: (e) => toast.error('Could not clear follow-up', normalizeApiError(e).message),
      }
    );
  }

  return (
    <section aria-label="Follow-up reminder" className="rounded-lg border border-line p-3.5">
      <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-subtle">
        <CalendarClock className="size-3.5" aria-hidden />
        Follow-up reminder
      </h3>
      <div className="space-y-3">
        <p className="text-sm text-ink-muted">
          {scheduled ? (
            notified ? (
              <>
                Follow-up was due <span className="font-medium text-ink">{formatDateTime(app.followUpAt as string)}</span> —
                notification sent.
              </>
            ) : (
              <>
                Follow-up scheduled for <span className="font-medium text-ink">{formatDateTime(app.followUpAt as string)}</span>.
                Admins get an in-app notification when it is due.
              </>
            )
          ) : (
            'No follow-up scheduled. Pick a date and time to remind the team later.'
          )}
        </p>
        {app.followUpNote ? <p className="rounded-md bg-surface-2/60 px-3 py-2 text-xs text-ink-muted">Note: {app.followUpNote}</p> : null}
        <div className="grid gap-2 sm:grid-cols-2">
          <Field id="app-follow-up-at" label="Follow-up at">
            <Input id="app-follow-up-at" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
          </Field>
          <Field id="app-follow-up-note" label="Note (optional)">
            <Input
              id="app-follow-up-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Call applicant about batch timing"
              maxLength={1000}
            />
          </Field>
        </div>
        <div className="flex justify-end gap-2">
          {scheduled ? (
            <Button size="sm" variant="secondary" onClick={clear} loading={setFollowUp.isPending} disabled={setFollowUp.isPending}>
              Clear follow-up
            </Button>
          ) : null}
          <Button size="sm" onClick={save} loading={setFollowUp.isPending} disabled={setFollowUp.isPending || !when}>
            {scheduled ? 'Reschedule' : 'Schedule follow-up'}
          </Button>
        </div>
      </div>
    </section>
  );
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
  const [followUp, setFollowUp] = useState<'' | 'due' | 'scheduled' | 'none'>('');
  const [sort, setSort] = useState<'newest' | 'followup'>('newest');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [emailTarget, setEmailTarget] = useState<LiveCourseApplication | null>(null);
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
    followUp: followUp || undefined,
    sort: sort === 'newest' ? undefined : sort,
  };
  const list = useLiveApplicationList(params);
  const detail = useLiveApplicationDetail(selectedId);
  const updateStatus = useUpdateLiveApplicationStatus();
  const updateRemarks = useUpdateLiveApplicationRemarks();
  const convert = useConvertLiveApplication();

  const rows = list.data?.data ?? [];
  const filtersActive = Boolean(
    debouncedSearch || status || courseId || startDate || endDate || applicationType || followUp || sort !== 'newest'
  );

  function resetFilters() {
    setSearch('');
    setStatus('');
    setCourseId('');
    setStartDate('');
    setEndDate('');
    setFollowUp('');
    setSort('newest');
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
            <Select
              value={followUp}
              onChange={(e) => {
                setFollowUp(e.target.value as '' | 'due' | 'scheduled' | 'none');
                setPage(1);
              }}
              className="lg:w-44"
              aria-label="Filter by follow-up"
            >
              <option value="">Any follow-up</option>
              <option value="due">Follow-up due</option>
              <option value="scheduled">Follow-up scheduled</option>
              <option value="none">No follow-up</option>
            </Select>
            <Select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as 'newest' | 'followup');
                setPage(1);
              }}
              className="lg:w-44"
              aria-label="Sort applications"
            >
              <option value="newest">Newest first</option>
              <option value="followup">Follow-up first</option>
            </Select>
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
                      </td>
                      <td className="hidden px-3 py-3 md:table-cell">
                        <span className="block text-xs text-ink">{a.currentCompany || '—'}</span>
                        <span className="block text-xs text-ink-subtle">{a.currentCity}</span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <Badge tone={STATUS_TONES[a.status]}>{statusLabel(a.status)}</Badge>
                          <ApplicationFollowUpBadge app={a} />
                        </div>
                      </td>
                      <td className="hidden px-3 py-3 text-xs text-ink-muted lg:table-cell">
                        {a.createdAt ? formatDate(a.createdAt) : '—'}
                      </td>
                      <td className="whitespace-nowrap py-3 pl-3 pr-4 text-right sm:pr-5">
                        <div className="inline-flex items-center gap-1.5">
                          <OutreachActionButtons
                            name={a.name}
                            phone={a.whatsappNumber}
                            whatsappText={`Hi ${a.name}, thank you for applying for "${courseTitle(a)}" at SkillBee (${a.applicationReference}). Our team is here to assist you!`}
                            onEmail={() => setEmailTarget(a)}
                          />
                          <Button variant="secondary" size="sm" onClick={() => setSelectedId(a.id)}>
                            <Eye className="size-4" aria-hidden />
                            View
                          </Button>
                        </div>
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
        placement="right"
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

            <ApplicationFollowUpSection app={app} />

            {app.convertedEnrollment ? (
              <p className="rounded-lg border border-line bg-surface-2 px-3 py-2 text-xs text-ink-muted">
                Converted to enrollment <span className="font-mono">{app.convertedEnrollment}</span>. Activate or
                manage it from the Enrollments page.
              </p>
            ) : null}
          </div>
        )}
      </Dialog>

      {emailTarget ? (
        <QuickEmailDialog
          recipient={{
            name: emailTarget.name,
            email: emailTarget.email,
            phone: emailTarget.whatsappNumber,
            reference: emailTarget.applicationReference,
            topic: courseTitle(emailTarget),
            contextType: 'course_application',
            contextId: emailTarget.id,
          }}
          templates={buildEnquiryEmailTemplates({
            name: emailTarget.name,
            topic: courseTitle(emailTarget),
            reference: emailTarget.applicationReference,
          })}
          onClose={() => setEmailTarget(null)}
        />
      ) : null}
    </div>
  );
}
