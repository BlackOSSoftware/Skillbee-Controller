'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Archive,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Layers,
  Pencil,
  Plus,
  Search,
  Settings2,
  Star,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input, Select } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { useToast } from '@/providers/toast-provider';
import { normalizeApiError } from '@/lib/api-error';
import { formatDateTime } from '@/features/assignments/display';
import { cn } from '@/lib/cn';
import {
  useDeleteService,
  useDuplicateService,
  useServiceCategories,
  useServicesList,
  useSetServiceStatus,
} from '../hooks';
import type { ServiceImageInput, ServiceItem, ServiceListParams, ServiceStatus } from '@/types/services';

const STATUS_TONE: Record<ServiceStatus, 'success' | 'warning' | 'neutral'> = {
  published: 'success',
  draft: 'warning',
  archived: 'neutral',
};

const TEMPLATE_LABELS: Record<string, string> = {
  corporate: 'Corporate',
  healthcare: 'Healthcare',
  consulting: 'Consulting',
  minimal: 'Minimal',
  process: 'Process',
  custom: 'Custom',
};

function imageUrl(value: ServiceImageInput): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value.secureUrl || '';
}

function KpiCard({
  label,
  value,
  icon: Icon,
  tone,
  active,
  onClick,
}: {
  label: string;
  value: number | undefined;
  icon: typeof FileText;
  tone: string;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex items-center gap-3 rounded-xl border border-line/70 bg-surface p-4 text-left shadow-card transition-all',
        active ? 'border-primary ring-2 ring-primary/20' : 'border-line/70 hover:border-primary/40 hover:shadow-pop',
        onClick ? 'cursor-pointer' : 'cursor-default'
      )}
    >
      <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg', tone)}>
        <Icon className="size-5" aria-hidden />
      </span>
      <span>
        <span className="block text-2xl font-bold leading-none text-ink">{value ?? '—'}</span>
        <span className="mt-1 block text-xs font-medium text-ink-muted">{label}</span>
      </span>
    </button>
  );
}

function ServiceRow({
  service,
  onDelete,
  onDuplicate,
  onToggleStatus,
  busy,
}: {
  service: ServiceItem;
  onDelete: (s: ServiceItem) => void;
  onDuplicate: (s: ServiceItem) => void;
  onToggleStatus: (s: ServiceItem) => void;
  busy: boolean;
}) {
  const thumb = imageUrl(service.heroImage);
  return (
    <tr className="border-b border-line/60 last:border-0 transition-colors hover:bg-surface-2/40">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          {thumb ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={thumb} alt="" className="size-11 rounded-lg border border-line/60 object-cover" loading="lazy" />
          ) : (
            <span className="flex size-11 items-center justify-center rounded-lg bg-gradient-to-br from-primary/10 to-accent/10 text-primary">
              <Layers className="size-4" aria-hidden />
            </span>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="truncate font-medium text-ink">{service.title}</p>
              {service.isFeatured ? <Star className="size-3.5 shrink-0 fill-warning text-warning" aria-label="Featured" /> : null}
            </div>
            <p className="truncate font-mono text-xs text-ink-subtle">/services/{service.slug}</p>
          </div>
        </div>
      </td>
      <td className="px-4 py-3 text-sm text-ink-muted">{service.categoryName || '—'}</td>
      <td className="px-4 py-3">
        <Badge tone="brand">{TEMPLATE_LABELS[service.template] ?? service.template}</Badge>
      </td>
      <td className="px-4 py-3">
        <Badge tone={service.seoStatus.complete ? 'success' : 'warning'}>
          SEO {service.seoStatus.score}/{service.seoStatus.total}
        </Badge>
      </td>
      <td className="px-4 py-3">
        <Badge tone={STATUS_TONE[service.status]}>{service.status}</Badge>
      </td>
      <td className="px-4 py-3">
        {service.showInNavbar ? <Badge tone="info">Navbar</Badge> : <span className="text-xs text-ink-subtle">Hidden</span>}
      </td>
      <td className="px-4 py-3 text-sm text-ink-muted">{service.displayOrder}</td>
      <td className="px-4 py-3 text-sm text-ink-muted">{formatDateTime(service.updatedAt)}</td>
      <td className="px-4 py-3">
        <div className="flex items-center justify-end gap-1">
          <Link
            href={`/services/${service.slug}`}
            target="_blank"
            className="rounded-md p-1.5 text-ink-subtle transition-colors hover:bg-surface-2 hover:text-ink"
            title="Preview on website"
            aria-label={`Preview ${service.title}`}
          >
            <ExternalLink className="size-4" aria-hidden />
          </Link>
          <Link
            href={`/services/${service.id}/edit`}
            className="rounded-md p-1.5 text-ink-subtle transition-colors hover:bg-surface-2 hover:text-ink"
            title="Edit"
            aria-label={`Edit ${service.title}`}
          >
            <Pencil className="size-4" aria-hidden />
          </Link>
          <button
            type="button"
            onClick={() => onToggleStatus(service)}
            disabled={busy}
            className="rounded-md p-1.5 text-ink-subtle transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-50"
            title={service.status === 'published' ? 'Unpublish' : 'Publish'}
            aria-label={service.status === 'published' ? `Unpublish ${service.title}` : `Publish ${service.title}`}
          >
            {service.status === 'published' ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
          </button>
          <button
            type="button"
            onClick={() => onDuplicate(service)}
            disabled={busy}
            className="rounded-md p-1.5 text-ink-subtle transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-50"
            title="Duplicate"
            aria-label={`Duplicate ${service.title}`}
          >
            <Copy className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => onDelete(service)}
            disabled={busy}
            className="rounded-md p-1.5 text-ink-subtle transition-colors hover:bg-surface-2 hover:text-danger disabled:opacity-50"
            title="Archive"
            aria-label={`Archive ${service.title}`}
          >
            <Trash2 className="size-4" aria-hidden />
          </button>
        </div>
      </td>
    </tr>
  );
}

export function ServicesWorkspace() {
  const router = useRouter();
  const toast = useToast();
  const [params, setParams] = useState<ServiceListParams>({ page: 1, limit: 15, sort: 'displayOrder' });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [template, setTemplate] = useState('');
  const [featured, setFeatured] = useState('');
  const [sort, setSort] = useState('displayOrder');
  const [deleteTarget, setDeleteTarget] = useState<ServiceItem | null>(null);

  const query = useServicesList(params);
  const categories = useServiceCategories();
  const setStatusMutation = useSetServiceStatus();
  const duplicateMutation = useDuplicateService();
  const deleteMutation = useDeleteService();
  const busy = setStatusMutation.isPending || duplicateMutation.isPending || deleteMutation.isPending;

  const stats = query.data?.stats;
  const hasFilters = Boolean(search || status || category || template || featured);

  function applyFilters(overrides: Partial<ServiceListParams> = {}) {
    setParams((p) => ({
      ...p,
      page: 1,
      search: search.trim() || undefined,
      status: (status || undefined) as ServiceStatus | 'all' | undefined,
      category: category || undefined,
      template: (template || undefined) as ServiceListParams['template'],
      featured: (featured || undefined) as 'true' | 'false' | undefined,
      sort: (sort || undefined) as ServiceListParams['sort'],
      ...overrides,
    }));
  }

  function quickStatus(next: string) {
    setStatus(next);
    applyFilters({ status: (next || undefined) as ServiceStatus | 'all' | undefined });
  }

  function clearFilters() {
    setSearch('');
    setStatus('');
    setCategory('');
    setTemplate('');
    setFeatured('');
    setSort('displayOrder');
    setParams({ page: 1, limit: 15, sort: 'displayOrder' });
  }

  async function handleToggleStatus(service: ServiceItem) {
    const next = service.status === 'published' ? 'draft' : 'published';
    try {
      await setStatusMutation.mutateAsync({ id: service.id, status: next });
      toast.success(next === 'published' ? 'Service published.' : 'Service unpublished.');
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  }

  async function handleDuplicate(service: ServiceItem) {
    try {
      const copy = await duplicateMutation.mutateAsync(service.id);
      toast.success('Service duplicated as draft.');
      router.push(`/services/${copy.id}/edit`);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast.success('Service archived.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-ink">Services</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Manage dynamic public service pages — content, sections, SEO and publishing.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => router.push('/services/categories')}>
            <Settings2 className="size-4" aria-hidden />
            Categories
          </Button>
          <Button onClick={() => router.push('/services/create')}>
            <Plus className="size-4" aria-hidden />
            Add Service
          </Button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Total services" value={stats ? stats.published + stats.draft + stats.archived : undefined} icon={Layers} tone="bg-primary/10 text-primary" onClick={() => quickStatus('')} active={!status} />
        <KpiCard label="Published" value={stats?.published} icon={Eye} tone="bg-success/10 text-success" onClick={() => quickStatus('published')} active={status === 'published'} />
        <KpiCard label="Drafts" value={stats?.draft} icon={FileText} tone="bg-warning/10 text-warning" onClick={() => quickStatus('draft')} active={status === 'draft'} />
        <KpiCard label="Featured" value={stats?.featured} icon={Star} tone="bg-accent/10 text-accent" onClick={() => { const next = featured === 'true' ? '' : 'true'; setFeatured(next); applyFilters({ featured: (next || undefined) as 'true' | undefined }); }} active={featured === 'true'} />
      </div>

      {/* Filters */}
      <Card className="p-4">
        <form
          className="grid grid-cols-2 items-center gap-2 sm:grid-cols-3 xl:grid-cols-[minmax(0,1.7fr)_repeat(5,minmax(0,1fr))_auto]"
          onSubmit={(e) => {
            e.preventDefault();
            applyFilters();
          }}
        >
          <div className="relative col-span-2 min-w-0 sm:col-span-3 xl:col-span-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title or slug…" className="pl-8" />
          </div>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </Select>
          <Select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
            <option value="">All categories</option>
            {(categories.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
          <Select value={template} onChange={(e) => setTemplate(e.target.value)} aria-label="Filter by template">
            <option value="">All templates</option>
            {Object.entries(TEMPLATE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </Select>
          <Select value={featured} onChange={(e) => setFeatured(e.target.value)} aria-label="Filter featured">
            <option value="">Featured: all</option>
            <option value="true">Featured only</option>
            <option value="false">Not featured</option>
          </Select>
          <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort by">
            <option value="displayOrder">Sort: display order</option>
            <option value="title">Sort: title</option>
            <option value="updatedAt">Sort: recently updated</option>
            <option value="createdAt">Sort: recently created</option>
          </Select>
          <div className="col-span-2 flex gap-2 sm:col-span-3 xl:col-span-1 xl:justify-end">
            <Button type="submit" className="flex-1 xl:flex-none">Apply</Button>
            {hasFilters ? (
              <Button type="button" variant="secondary" onClick={clearFilters}>
                Clear
              </Button>
            ) : null}
          </div>
        </form>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden">
        {query.isLoading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        ) : !query.data || query.data.services.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <Archive className="mx-auto size-8 text-ink-subtle" aria-hidden />
            <p className="mt-3 text-sm font-medium text-ink">No services found</p>
            <p className="mt-1 text-xs text-ink-muted">
              {hasFilters
                ? 'Try adjusting your filters.'
                : 'Create your first service to publish it on the website.'}
            </p>
            {!hasFilters ? (
              <Button className="mt-4" onClick={() => router.push('/services/create')}>
                <Plus className="size-4" aria-hidden />
                Add Service
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1020px] text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-2/50 text-xs uppercase tracking-wide text-ink-subtle">
                  <th className="px-4 py-3 font-medium">Service</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Template</th>
                  <th className="px-4 py-3 font-medium">SEO</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Navbar</th>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Updated</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody>
                {query.data.services.map((s) => (
                  <ServiceRow
                    key={s.id}
                    service={s}
                    busy={busy}
                    onDelete={setDeleteTarget}
                    onDuplicate={handleDuplicate}
                    onToggleStatus={handleToggleStatus}
                  />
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Archive service?"
        description={
          deleteTarget
            ? `"${deleteTarget.title}" will be archived and hidden from the public website. Its Cloudinary images are deleted unless still used elsewhere.`
            : ''
        }
        confirmLabel="Archive"
        loading={deleteMutation.isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
