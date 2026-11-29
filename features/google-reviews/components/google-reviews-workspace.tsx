'use client';

import { useEffect, useState } from 'react';
import {
  ExternalLink,
  RefreshCw,
  Save,
  Search,
  Star,
  Store,
  RefreshCcw,
  TrendingUp,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field, Input, Select } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { useToast } from '@/providers/toast-provider';
import { normalizeApiError } from '@/lib/api-error';
import { formatDateTime } from '@/features/assignments/display';
import {
  useGoogleReviewsList,
  useGoogleReviewsStatus,
  useSyncGoogleReviews,
  useUpdateGoogleSettings,
} from '../hooks';
import type {
  GoogleIntegrationStatus,
  GoogleReviewListParams,
} from '@/types/google-reviews';

const SYNC_STATUS_TONE: Record<string, 'success' | 'danger' | 'warning' | 'neutral' | 'info'> = {
  success: 'success',
  error: 'danger',
  not_configured: 'warning',
  never: 'neutral',
};

const SYNC_STATUS_LABEL: Record<string, string> = {
  success: 'Completed',
  error: 'Failed',
  not_configured: 'Not Configured',
  never: 'Idle',
};

function SummaryCard({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <Card className="flex items-center gap-4 p-5 transition-shadow duration-300 hover:shadow-md">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs font-semibold uppercase tracking-wide text-ink-subtle">{label}</p>
        <p className="mt-0.5 truncate text-xl font-bold text-ink">{value}</p>
        {sub ? <p className="truncate text-xs text-ink-muted">{sub}</p> : null}
      </div>
    </Card>
  );
}

function StatusPanel({ status, syncing }: { status: GoogleIntegrationStatus; syncing: boolean }) {
  const s = status;
  const stats = [
    { label: 'Fetched', value: s.lastSyncFetched },
    { label: 'New', value: s.lastSyncInserted },
    { label: 'Updated', value: s.lastSyncUpdated },
  ];
  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-ink">Sync Status</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Reviews sync from the official Google Business Profile API. Credentials stay server-side.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={syncing ? 'info' : SYNC_STATUS_TONE[s.lastSyncStatus] ?? 'neutral'}>
            {syncing ? 'Running' : SYNC_STATUS_LABEL[s.lastSyncStatus] ?? s.lastSyncStatus}
          </Badge>
          <Badge tone={s.configured ? 'success' : 'warning'}>
            {s.configured ? 'Connected' : s.envConfigured ? 'Missing account/location' : 'OAuth not configured'}
          </Badge>
        </div>
      </div>

      <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-ink-subtle">Account ID</dt>
          <dd className="mt-1 truncate text-sm text-ink">{s.accountId || '—'}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-ink-subtle">Location ID</dt>
          <dd className="mt-1 truncate text-sm text-ink">{s.locationId || '—'}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-ink-subtle">Last Sync</dt>
          <dd className="mt-1 text-sm text-ink">{s.lastSyncAt ? formatDateTime(s.lastSyncAt) : 'Never'}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-ink-subtle">Last Error</dt>
          <dd className="mt-1 break-words text-sm text-ink-muted">{s.lastSyncError || '—'}</dd>
        </div>
      </dl>

      <div className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-5">
        {stats.map((item) => (
          <div key={item.label} className="rounded-xl bg-surface-2/60 px-4 py-3 text-center">
            <p className="text-2xl font-bold text-ink">{item.value}</p>
            <p className="text-xs font-medium uppercase tracking-wide text-ink-subtle">{item.label}</p>
          </div>
        ))}
      </div>

      {s.syncHistory && s.syncHistory.length > 0 ? (
        <div className="mt-5 border-t border-line pt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">Recent Sync History</p>
          <ul className="mt-2 divide-y divide-line/60">
            {s.syncHistory.slice(0, 5).map((h, i) => (
              <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm">
                <Badge tone={SYNC_STATUS_TONE[h.status] ?? 'neutral'}>{h.status}</Badge>
                <span className="text-ink-muted">{formatDateTime(h.at)}</span>
                <span className="text-xs text-ink-subtle">
                  {h.fetched} fetched · {h.inserted} new · {h.updated} updated
                </span>
                {h.error ? <span className="w-full truncate text-xs text-danger" title={h.error}>{h.error}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Card>
  );
}

function SettingsCard() {
  const status = useGoogleReviewsStatus();
  const update = useUpdateGoogleSettings();
  const toast = useToast();
  const [accountId, setAccountId] = useState('');
  const [locationId, setLocationId] = useState('');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (status.data && !hydrated) {
      setAccountId(status.data.accountId || '');
      setLocationId(status.data.locationId || '');
      setHydrated(true);
    }
  }, [status.data, hydrated]);

  const dirty =
    hydrated &&
    status.data &&
    (accountId.trim() !== (status.data.accountId || '') ||
      locationId.trim() !== (status.data.locationId || ''));

  async function handleSave() {
    try {
      await update.mutateAsync({
        accountId: accountId.trim(),
        locationId: locationId.trim(),
      });
      toast.success('Google integration settings saved.');
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  }

  return (
    <Card className="p-6">
      <h2 className="text-base font-semibold text-ink">Connection Settings</h2>
      <p className="mt-1 text-sm text-ink-muted">
        OAuth credentials are configured via environment variables (<code>GOOGLE_CLIENT_ID</code>,{' '}
        <code>GOOGLE_CLIENT_SECRET</code>, <code>GOOGLE_REFRESH_TOKEN</code>) and are never exposed here.
      </p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field id="ga-account" label="Google Account ID">
          <Input
            id="ga-account"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            placeholder="accounts/1234567890"
          />
        </Field>
        <Field id="ga-location" label="Google Location ID">
          <Input
            id="ga-location"
            value={locationId}
            onChange={(e) => setLocationId(e.target.value)}
            placeholder="locations/9876543210"
          />
        </Field>
      </div>
      <div className="mt-5 flex items-center gap-3">
        <Button onClick={handleSave} disabled={!dirty || update.isPending}>
          <Save className="size-4" aria-hidden />
          {update.isPending ? 'Saving…' : 'Save Settings'}
        </Button>
        {!status.data?.envConfigured ? (
          <p className="text-xs text-warning">
            OAuth env vars are not set — sync will remain unavailable until they are configured.
          </p>
        ) : null}
      </div>
    </Card>
  );
}

function ReviewsTable() {
  const [params, setParams] = useState<GoogleReviewListParams>({ page: 1, limit: 10 });
  const [search, setSearch] = useState('');
  const [rating, setRating] = useState('');
  const query = useGoogleReviewsList(params);

  function applyFilters() {
    setParams((p) => ({
      ...p,
      page: 1,
      search: search.trim() || undefined,
      rating: rating ? Number(rating) : undefined,
    }));
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <h2 className="text-base font-semibold text-ink">Synced Google Reviews</h2>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            applyFilters();
          }}
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search author or text…"
              className="w-48 pl-8"
            />
          </div>
          <Select value={rating} onChange={(e) => setRating(e.target.value)} className="w-32" aria-label="Filter by rating">
            <option value="">All ratings</option>
            {[5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={r}>{r} star{r > 1 ? 's' : ''}</option>
            ))}
          </Select>
          <Button type="submit" variant="secondary" size="sm">Filter</Button>
        </form>
      </div>

      {query.isLoading ? (
        <div className="space-y-3 p-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : !query.data || query.data.reviews.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <Store className="mx-auto size-8 text-ink-subtle" aria-hidden />
          <p className="mt-3 text-sm font-medium text-ink">No Google reviews found</p>
          <p className="mt-1 text-xs text-ink-muted">
            {params.search || params.rating
              ? 'Try adjusting your filters.'
              : 'Configure the integration and run Sync Now to pull reviews from Google.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wide text-ink-subtle">
                <th className="px-5 py-3 font-medium">Reviewer</th>
                <th className="px-5 py-3 font-medium">Rating</th>
                <th className="px-5 py-3 font-medium">Review</th>
                <th className="px-5 py-3 font-medium">Published</th>
                <th className="px-5 py-3 font-medium">Google ID</th>
                <th className="px-5 py-3 font-medium">Sync Status</th>
                <th className="px-5 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {query.data.reviews.map((r) => (
                <tr key={r.id} className="border-b border-line/60 last:border-0 transition-colors hover:bg-surface-2/40">
                  <td className="px-5 py-3">
                    <p className="font-medium text-ink">{r.authorName}</p>
                  </td>
                  <td className="px-5 py-3">
                    <span className="inline-flex items-center gap-1 text-ink">
                      <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden />
                      {r.rating}
                    </span>
                  </td>
                  <td className="max-w-md px-5 py-3">
                    <p className="line-clamp-2 text-ink-muted">{r.reviewText || '—'}</p>
                  </td>
                  <td className="px-5 py-3 text-ink-muted">{formatDateTime(r.publishedAt)}</td>
                  <td className="px-5 py-3">
                    <span className="font-mono text-xs text-ink-subtle">{r.externalReviewId}</span>
                  </td>
                  <td className="px-5 py-3">
                    {r.isDeleted ? <Badge tone="danger">Deleted on Google</Badge> : <Badge tone="success">Active</Badge>}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {r.googleMapsReviewUrl ? (
                      <a
                        href={r.googleMapsReviewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary-hover"
                      >
                        View <ExternalLink className="size-3" aria-hidden />
                      </a>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination
        meta={query.data?.pagination}
        onPageChange={(page) => setParams((p) => ({ ...p, page }))}
        disabled={query.isFetching}
      />
    </Card>
  );
}

export function GoogleReviewsWorkspace() {
  const status = useGoogleReviewsStatus();
  const sync = useSyncGoogleReviews();
  const toast = useToast();
  const syncing = sync.isPending;

  async function handleSync() {
    try {
      const result = await sync.mutateAsync();
      toast.success(
        `Sync complete — ${result.fetched} fetched, ${result.inserted} new, ${result.updated} updated.`
      );
    } catch (err) {
      const normalized = normalizeApiError(err);
      toast.error(normalized.message);
    }
  }

  const s = status.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-ink">Google Reviews</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Sync and monitor reviews from the verified Google Business Profile.
          </p>
        </div>
        <Button onClick={handleSync} disabled={syncing || !s?.configured}>
          <RefreshCw className={syncing ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          {syncing ? 'Syncing…' : 'Sync Now'}
        </Button>
      </div>

      {status.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : status.isError || !s ? (
        <ErrorState error={status.error} onRetry={() => status.refetch()} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              icon={<Star className="size-5" aria-hidden />}
              label="Total Google Reviews"
              value={String(s.totalReviewCount)}
              sub="From Google Business Profile"
            />
            <SummaryCard
              icon={<TrendingUp className="size-5" aria-hidden />}
              label="Average Rating"
              value={s.averageRating != null ? `${s.averageRating.toFixed(1)} / 5` : '—'}
              sub="Across synced reviews"
            />
            <SummaryCard
              icon={<RefreshCcw className="size-5" aria-hidden />}
              label="Last Successful Sync"
              value={s.lastSyncStatus === 'success' && s.lastSyncAt ? formatDateTime(s.lastSyncAt) : 'Never'}
              sub={s.lastSyncStatus === 'success' ? 'Completed' : 'No successful sync yet'}
            />
            <SummaryCard
              icon={<RefreshCw className="size-5" aria-hidden />}
              label="Last Sync Status"
              value={syncing ? 'Running' : SYNC_STATUS_LABEL[s.lastSyncStatus] ?? s.lastSyncStatus}
              sub={s.lastSyncError ? 'See error below' : undefined}
            />
          </div>

          <StatusPanel status={s} syncing={syncing} />
          <SettingsCard />
          <ReviewsTable />
        </>
      )}
    </div>
  );
}
