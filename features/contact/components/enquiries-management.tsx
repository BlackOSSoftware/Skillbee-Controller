'use client';

import { CalendarClock, CheckCircle2, CircleDot, Eye, Inbox, Lock, Mail, Search, X } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Select } from '@/components/ui/input';
import { KpiCard } from '@/components/ui/kpi-card';
import { ActionMenu, type MenuItem } from '@/components/ui/menu';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { cn } from '@/lib/cn';
import { formatDate, formatRelative } from '@/lib/format';
import type { ContactEnquiry, EnquiryCategory, EnquiryListParams, SupportStatus } from '@/types/contact';
import { ENQUIRY_CATEGORY_LABEL, SupportStatusBadge } from '../display';
import { ENQUIRY_STAT_KEYS, useEnquiryList, useEnquiryStats, type EnquiryStatKey } from '../hooks';
import { EnquiryDrawer } from './enquiry-drawer';
import { EnquiryStatusDialog } from './enquiry-actions';
import { CourseApplications } from './course-applications';
import {
  buildEnquiryEmailTemplates,
  OutreachActionButtons,
  QuickEmailDialog,
} from '@/components/outreach/quick-email-dialog';
import type { ApplicationType } from '@/types/live-applications';

const PAGE_SIZES = [10, 20, 50];

const STAT_CARD: Record<EnquiryStatKey, { label: string; hint: string; icon: typeof Inbox; tone: 'purple' | 'sky' | 'amber' | 'teal' | 'coral' }> = {
  all: { label: 'Total enquiries', hint: 'Excludes deleted', icon: Inbox, tone: 'purple' },
  open: { label: 'Open', hint: 'Awaiting review', icon: CircleDot, tone: 'sky' },
  reviewed: { label: 'Reviewed', hint: 'Being handled', icon: Mail, tone: 'amber' },
  resolved: { label: 'Resolved', hint: 'Answered & closed out', icon: CheckCircle2, tone: 'teal' },
  closed: { label: 'Closed', hint: 'Archived', icon: Lock, tone: 'coral' },
};

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'last_activity', label: 'Recent activity' },
  { value: 'followup', label: 'Follow-up first' },
] as const;

type EnquirySort = (typeof SORT_OPTIONS)[number]['value'];

const FOLLOW_UP_OPTIONS = [
  { value: '', label: 'Any follow-up' },
  { value: 'due', label: 'Follow-up due' },
  { value: 'scheduled', label: 'Follow-up scheduled' },
  { value: 'none', label: 'No follow-up' },
] as const;

type FollowUpFilter = '' | 'due' | 'scheduled' | 'none';

/** due = time passed & not yet notified; scheduled = future; notified = already sent. */
function followUpBadgeState(e: ContactEnquiry): 'due' | 'scheduled' | 'notified' | 'none' {
  if (!e.followUpAt) return 'none';
  if (e.followUpNotifiedAt) return 'notified';
  return new Date(e.followUpAt).getTime() <= Date.now() ? 'due' : 'scheduled';
}

function FollowUpBadge({ enquiry }: { enquiry: ContactEnquiry }) {
  const state = followUpBadgeState(enquiry);
  if (state === 'none') return null;
  if (state === 'due') {
    return (
      <span title={enquiry.followUpNote || undefined}>
        <Badge tone="danger">
          <CalendarClock className="mr-1 size-3" aria-hidden />
          Follow-up due
        </Badge>
      </span>
    );
  }
  if (state === 'scheduled') {
    return (
      <span title={enquiry.followUpNote || undefined}>
        <Badge tone="warning">
          <CalendarClock className="mr-1 size-3" aria-hidden />
          Follow-up {formatDate(enquiry.followUpAt as string)}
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

type EnquiryView = 'all' | 'live' | 'prerecorded' | 'enquiries';

const ENQUIRY_VIEWS: Array<{ id: EnquiryView; label: string }> = [
  { id: 'all', label: 'All Applications' },
  { id: 'live', label: 'Live Session Applications' },
  { id: 'prerecorded', label: 'Prerecorded Course Applications' },
  { id: 'enquiries', label: 'Website Enquiries' },
];

const VIEW_TO_TYPE: Record<Exclude<EnquiryView, 'enquiries'>, ApplicationType | undefined> = {
  all: undefined,
  live: 'LIVE_SESSION',
  prerecorded: 'PRERECORDED',
};

export function EnquiriesManagement() {
  const [view, setView] = useState<EnquiryView>('all');
  const stats = useEnquiryStats();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<SupportStatus | ''>('');
  const [category, setCategory] = useState<EnquiryCategory | ''>('');
  const [followUp, setFollowUp] = useState<FollowUpFilter>('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sort, setSort] = useState<EnquirySort>('newest');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [viewing, setViewing] = useState<ContactEnquiry | null>(null);
  const [statusDialog, setStatusDialog] = useState<{ enquiry: ContactEnquiry; target: SupportStatus } | null>(null);
  const [emailTarget, setEmailTarget] = useState<ContactEnquiry | null>(null);

  const debounced = useDebouncedValue(search.trim(), 350);
  const params: EnquiryListParams = {
    page,
    limit,
    search: debounced || undefined,
    status: status || undefined,
    category: category || undefined,
    followUp: followUp || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    sort: sort === 'newest' ? undefined : sort,
  };
  const list = useEnquiryList(params);
  const rows = list.data?.data ?? [];
  const filtered = Boolean(debounced || status || category || followUp || startDate || endDate);

  const resetPage =
    <T,>(setter: (v: T) => void) =>
    (v: T) => {
      setter(v);
      setPage(1);
    };

  function applyStat(key: EnquiryStatKey) {
    setStatus(key === 'all' ? '' : key);
    setPage(1);
  }

  const statActive = (key: EnquiryStatKey) => (key === 'all' ? !status : status === key);

  if (view !== 'enquiries') {
    return (
      <div className="space-y-4">
        <EnquiryViewTabs view={view} onChange={setView} />
        <CourseApplications applicationType={VIEW_TO_TYPE[view]} />
      </div>
    );
  }

  function clearAll() {
    setSearch('');
    setStatus('');
    setCategory('');
    setFollowUp('');
    setStartDate('');
    setEndDate('');
    setSort('newest');
    setPage(1);
  }

  const menu = (e: ContactEnquiry): MenuItem[] => [
    { key: 'view', label: 'View enquiry', icon: <Eye className="size-4" />, onSelect: () => setViewing(e) },
    { key: 'follow-up', label: 'Schedule follow-up…', icon: <CalendarClock className="size-4" />, onSelect: () => setViewing(e) },
    ...(['reviewed', 'resolved', 'closed', 'open'] as SupportStatus[])
      .filter((s) => s !== e.status)
      .map((s) => ({
        key: `status-${s}`,
        label: `Mark as ${s === 'open' ? 'Open' : s[0].toUpperCase() + s.slice(1)}…`,
        icon: <CircleDot className="size-4" />,
        onSelect: () => setStatusDialog({ enquiry: e, target: s }),
      })),
  ];

  return (
    <>
      <div className="mb-4">
        <EnquiryViewTabs view={view} onChange={setView} />
      </div>
      <section aria-label="Enquiry overview" className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {ENQUIRY_STAT_KEYS.map((key) => {
          const meta = STAT_CARD[key];
          const Icon = meta.icon;
          return (
            <KpiCard
              key={key}
              label={meta.label}
              hint={meta.hint}
              icon={Icon}
              tone={meta.tone}
              value={stats[key].value}
              isLoading={stats[key].isLoading}
              error={stats[key].error}
              active={statActive(key)}
              onClick={() => applyStat(key)}
            />
          );
        })}
      </section>

      <Card className="min-w-0">
        <div className="flex flex-col gap-3 border-b border-line p-3 sm:p-4">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-ink">{filtered ? 'Filtered enquiries' : 'All enquiries'}</h2>
            <p className="text-xs text-ink-muted">Search matches the reference, name, email, subject or message.</p>
          </div>
          <div className="flex flex-col gap-2 xl:flex-row xl:items-center">
            <div className="flex min-w-0 gap-2 xl:w-72 xl:shrink-0">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
                <Input type="search" value={search} onChange={(e) => resetPage(setSearch)(e.target.value)} placeholder="Search enquiries" className="pl-9" aria-label="Search enquiries" />
              </div>
              {filtered || sort !== 'newest' ? (
                <span className="shrink-0 xl:hidden">
                  <Button variant="ghost" onClick={clearAll}>
                    <X className="size-4" aria-hidden />
                    Clear
                  </Button>
                </span>
              ) : null}
            </div>
            <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
              <Select value={status} onChange={(e) => resetPage(setStatus)(e.target.value as SupportStatus | '')} aria-label="Filter by status">
                <option value="">Any status</option>
                <option value="open">Open</option>
                <option value="reviewed">Reviewed</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </Select>
              <Select value={category} onChange={(e) => resetPage(setCategory)(e.target.value as EnquiryCategory | '')} aria-label="Filter by category">
                <option value="">Any category</option>
                {Object.entries(ENQUIRY_CATEGORY_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
              <Select value={followUp} onChange={(e) => resetPage(setFollowUp)(e.target.value as FollowUpFilter)} aria-label="Filter by follow-up">
                {FOLLOW_UP_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
              <Input type="date" value={startDate} onChange={(e) => resetPage(setStartDate)(e.target.value)} aria-label="From date" title="From date" />
              <Input type="date" value={endDate} onChange={(e) => resetPage(setEndDate)(e.target.value)} aria-label="To date" title="To date" />
              <Select value={sort} onChange={(e) => resetPage(setSort)(e.target.value as EnquirySort)} aria-label="Sort enquiries" className="col-span-2 md:col-span-1">
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </div>
            {filtered || sort !== 'newest' ? (
              <span className="hidden shrink-0 xl:block">
                <Button variant="ghost" onClick={clearAll}>
                  <X className="size-4" aria-hidden />
                  Clear
                </Button>
              </span>
            ) : null}
          </div>
        </div>

        {list.isError ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : !list.isPending && !rows.length ? (
          <EmptyState
            icon={<Inbox className="size-5" aria-hidden />}
            title={filtered ? 'No enquiries match these filters' : 'No enquiries yet'}
            description={filtered ? 'Try another search, status, category or date range.' : 'Website contact form submissions will appear here.'}
            action={
              filtered ? (
                <Button size="sm" variant="secondary" onClick={clearAll}>
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="relative hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="whitespace-nowrap border-b border-line bg-surface-2/60 text-[11px] font-medium uppercase tracking-wide text-ink-muted">
                  <tr>
                    <th scope="col" className="py-2.5 pl-5 pr-3">Reference</th>
                    <th scope="col" className="px-3 py-2.5">Visitor</th>
                    <th scope="col" className="px-3 py-2.5">Subject</th>
                    <th scope="col" className="px-3 py-2.5">Category</th>
                    <th scope="col" className="px-3 py-2.5">Status</th>
                    <th scope="col" className="hidden px-3 py-2.5 lg:table-cell">Received</th>
                    <th scope="col" className="py-2.5 pl-3 pr-5">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className={cn('divide-y divide-line', list.isPlaceholderData && 'opacity-60')}>
                  {list.isPending
                    ? Array.from({ length: 6 }).map((_, i) => (
                        <tr key={i}>
                          <td className="py-3.5 pl-5 pr-3">
                            <Skeleton className="h-3.5 w-24" />
                          </td>
                          <td className="px-3 py-3.5">
                            <Skeleton className="h-3.5 w-32" />
                            <Skeleton className="mt-1.5 h-3 w-40" />
                          </td>
                          <td className="px-3 py-3.5">
                            <Skeleton className="h-3.5 w-48" />
                          </td>
                          <td className="px-3 py-3.5">
                            <Skeleton className="h-5 w-20" />
                          </td>
                          <td className="px-3 py-3.5">
                            <Skeleton className="h-5 w-16" />
                          </td>
                          <td className="hidden px-3 py-3.5 lg:table-cell">
                            <Skeleton className="h-3.5 w-20" />
                          </td>
                          <td className="py-3.5 pl-3 pr-5" />
                        </tr>
                      ))
                    : rows.map((e) => (
                        <tr key={e.id} className="group align-top transition-colors hover:bg-surface-2/50">
                          <td className="py-3.5 pl-5 pr-3">
                            <button type="button" onClick={() => setViewing(e)} className="font-mono text-xs font-medium text-primary hover:underline">
                              {e.referenceNumber}
                            </button>
                          </td>
                          <td className="w-px whitespace-nowrap px-3 py-3.5">
                            <p className="font-medium text-ink">{e.name}</p>
                            <p className="text-xs text-ink-muted">{e.email}</p>
                            {e.phone ? <p className="text-xs text-ink-subtle">{e.phone}</p> : null}
                            {e.duplicateCount ? (
                              <span className="mt-1 inline-block" title="Same visitor submitted multiple enquiries in this category">
                                <Badge tone="warning">Repeat ×{e.duplicateCount + 1}</Badge>
                              </span>
                            ) : null}
                          </td>
                          <td className="w-full min-w-56 max-w-0 px-3 py-3.5">
                            <button type="button" onClick={() => setViewing(e)} className="block w-full text-left">
                              <span className="block truncate font-medium text-ink group-hover:text-primary">{e.subject}</span>
                              <span className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink-muted">{e.message}</span>
                            </button>
                          </td>
                          <td className="w-px px-3 py-3.5">
                            <Badge tone="neutral">{ENQUIRY_CATEGORY_LABEL[e.category] ?? e.category}</Badge>
                          </td>
                          <td className="w-px px-3 py-3.5">
                            <div className="flex flex-col items-start gap-1">
                              <SupportStatusBadge status={e.status} />
                              <FollowUpBadge enquiry={e} />
                            </div>
                          </td>
                          <td className="hidden w-px whitespace-nowrap px-3 py-3.5 text-xs text-ink-muted lg:table-cell" title={formatDate(e.createdAt)}>
                            {formatDate(e.createdAt)}
                            <span className="block text-[11px] text-ink-subtle">{formatRelative(e.lastActivityAt)}</span>
                          </td>
                          <td className="w-px whitespace-nowrap py-3 pl-3 pr-5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <OutreachActionButtons
                                name={e.name}
                                phone={e.phone}
                                whatsappText={`Hi ${e.name}, thank you for contacting SkillBee regarding "${e.subject}" (${e.referenceNumber}). How can we help you today?`}
                                onEmail={() => setEmailTarget(e)}
                              />
                              <ActionMenu label={`Actions for enquiry ${e.referenceNumber}`} items={menu(e)} />
                            </div>
                          </td>
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>

            <ul className={cn('divide-y divide-line md:hidden', list.isPlaceholderData && 'opacity-60')}>
              {list.isPending
                ? Array.from({ length: 4 }).map((_, i) => (
                    <li key={i} className="space-y-2 p-4">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-3 w-2/3" />
                    </li>
                  ))
                : rows.map((e) => (
                    <li key={e.id} className="flex items-start gap-3 p-4">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <Inbox className="size-4" aria-hidden />
                      </span>
                      <button type="button" onClick={() => setViewing(e)} className="min-w-0 flex-1 space-y-1 text-left">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate font-mono text-xs font-medium text-primary">{e.referenceNumber}</span>
                          <SupportStatusBadge status={e.status} />
                        </span>
                        <span className="flex flex-wrap items-center gap-1.5">
                          <FollowUpBadge enquiry={e} />
                          {e.duplicateCount ? (
                            <Badge tone="warning">Repeat ×{e.duplicateCount + 1}</Badge>
                          ) : null}
                        </span>
                        <span className="block truncate text-sm font-medium text-ink">{e.subject}</span>
                        <span className="block truncate text-xs text-ink-muted">
                          {e.name} · {e.email}
                        </span>
                        <span className="block text-[11px] text-ink-subtle">
                          {ENQUIRY_CATEGORY_LABEL[e.category] ?? e.category} · {formatDate(e.createdAt)}
                        </span>
                      </button>
                      <div className="flex shrink-0 items-center gap-1">
                        <OutreachActionButtons
                          name={e.name}
                          phone={e.phone}
                          whatsappText={`Hi ${e.name}, thank you for contacting SkillBee regarding "${e.subject}" (${e.referenceNumber}). How can we help you today?`}
                          onEmail={() => setEmailTarget(e)}
                        />
                        <ActionMenu label={`Actions for enquiry ${e.referenceNumber}`} items={menu(e)} />
                      </div>
                    </li>
                  ))}
            </ul>
          </>
        )}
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
      </Card>

      {viewing ? <EnquiryDrawer key={viewing.id} seed={viewing} onClose={() => setViewing(null)} /> : null}
      {statusDialog ? <EnquiryStatusDialog enquiry={statusDialog.enquiry} target={statusDialog.target} onClose={() => setStatusDialog(null)} /> : null}
      {emailTarget ? (
        <QuickEmailDialog
          recipient={{
            name: emailTarget.name,
            email: emailTarget.email,
            phone: emailTarget.phone,
            reference: emailTarget.referenceNumber,
            topic: emailTarget.subject,
            contextType: 'enquiry',
            contextId: emailTarget.id,
          }}
          templates={buildEnquiryEmailTemplates({
            name: emailTarget.name,
            topic: emailTarget.subject,
            reference: emailTarget.referenceNumber,
          })}
          onClose={() => setEmailTarget(null)}
        />
      ) : null}
    </>
  );
}

function EnquiryViewTabs({ view, onChange }: { view: EnquiryView; onChange: (v: EnquiryView) => void }) {
  return (
    <div
      role="tablist"
      aria-label="Website enquiry sections"
      className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line [scrollbar-width:none]"
    >
      {ENQUIRY_VIEWS.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={view === t.id}
          onClick={() => onChange(t.id)}
          className={cn(
            '-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/35',
            view === t.id
              ? 'border-primary font-semibold text-ink'
              : 'border-transparent text-ink-muted hover:text-ink'
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
