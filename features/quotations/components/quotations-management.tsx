'use client';

import {
  CircleCheckBig,
  Copy,
  Download,
  Eye,
  FilePlus2,
  FileText,
  Files,
  Hourglass,
  Pencil,
  Printer,
  Receipt,
  Search,
  Send,
  Settings2,
  Share2,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input, Select } from '@/components/ui/input';
import { KpiCard, type KpiTone } from '@/components/ui/kpi-card';
import { ActionMenu, type MenuItem } from '@/components/ui/menu';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { RefreshButton } from '@/components/ui/refresh-button';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { normalizeApiError } from '@/lib/api-error';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/format';
import { queryKeys } from '@/lib/query-keys';
import { useToast } from '@/providers/toast-provider';
import { QUOTE_STATUSES, type QuoteDocKind, type QuoteStatus, type Quotation, type QuotationStats } from '@/types/quotations';
import { formatInr, quoteStatusLabel, QuoteStatusBadge } from '../display';
import { useDeleteQuotation, useDownloadQuotationPdf, useQuotationAction, useQuotationList, useQuotationPdf, useQuotationStats } from '../hooks';
import { PaymentDialog } from './payment-dialog';
import { PdfPreviewDialog, printPdfBlob } from './pdf-preview-dialog';
import { QuoteEditor } from './quote-editor';
import { ShareDialog } from './share-dialog';
import { TaxManagerDialog } from './tax-manager-dialog';

const PAGE_SIZES = [10, 20, 50];

const KPIS: Array<{ key: keyof QuotationStats; status: QuoteStatus | ''; label: string; hint: string; tone: KpiTone; icon: typeof FileText }> = [
  { key: 'all', status: '', label: 'All quotes', hint: 'Every status', tone: 'slate', icon: Files },
  { key: 'draft', status: 'draft', label: 'Draft', hint: 'Not shared yet', tone: 'purple', icon: FileText },
  { key: 'sent', status: 'sent', label: 'Sent', hint: 'Awaiting response', tone: 'sky', icon: Send },
  { key: 'accepted', status: 'accepted', label: 'Accepted', hint: 'Ready to invoice', tone: 'teal', icon: CircleCheckBig },
  { key: 'invoiced', status: 'invoiced', label: 'Invoiced', hint: '', tone: 'coral', icon: Receipt },
  { key: 'expired', status: 'expired', label: 'Expired', hint: 'Past expiration date', tone: 'amber', icon: Hourglass },
];

type Modal =
  | { type: 'editor'; id: string | null }
  | { type: 'preview' | 'share'; quotation: Quotation; kind: QuoteDocKind }
  | { type: 'payment' | 'delete' | 'convert'; quotation: Quotation }
  | { type: 'taxes' }
  | null;

export function QuotationsManagement() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<QuoteStatus | ''>('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [modal, setModal] = useState<Modal>(null);
  const debounced = useDebouncedValue(search.trim(), 400);
  const stats = useQuotationStats();
  const list = useQuotationList({ page, limit, search: debounced || undefined, status: status || undefined });
  const action = useQuotationAction();
  const remove = useDeleteQuotation();
  const download = useDownloadQuotationPdf();
  const printer = useQuotationPdf();
  const rows = list.data?.quotations ?? [];
  const filtered = Boolean(debounced || status);

  function applyStatus(next: QuoteStatus | '') {
    setStatus(next);
    setPage(1);
  }

  function run(q: Quotation, kind: 'duplicate' | 'accept' | 'convert') {
    action.mutate(
      { id: q.id, action: kind },
      {
        onSuccess: (r) => {
          if (kind === 'duplicate') {
            toast.success('Quote duplicated', `${r.quoteLabel} created as a draft.`);
            setModal({ type: 'editor', id: r.id });
          } else if (kind === 'accept') {
            toast.success('Marked as accepted', `${r.quoteLabel} can now be converted to an invoice.`);
          } else {
            toast.success('Invoice created', `Invoice ${r.invoice?.invoiceLabel} from quote ${r.quoteLabel}.`);
            setModal({ type: 'preview', quotation: r, kind: 'invoice' });
          }
        },
        onError: (err) => toast.error('Action failed', normalizeApiError(err).message),
      }
    );
  }

  function downloadPdf(q: Quotation, kind: QuoteDocKind) {
    download.mutate({ quotation: q, kind }, { onError: (err) => toast.error('Download failed', normalizeApiError(err).message) });
  }

  function printPdf(q: Quotation, kind: QuoteDocKind) {
    printer.mutate(
      { quotation: q, kind },
      { onSuccess: (file) => printPdfBlob(file.blob), onError: (err) => toast.error('Print failed', normalizeApiError(err).message) }
    );
  }

  function actionsFor(q: Quotation): MenuItem[] {
    const invoiced = q.status === 'invoiced';
    const items: MenuItem[] = [
      { key: 'edit', label: 'Edit', icon: <Pencil className="size-4" />, disabled: invoiced, onSelect: () => setModal({ type: 'editor', id: q.id }) },
      { key: 'preview', label: 'Preview', icon: <Eye className="size-4" />, onSelect: () => setModal({ type: 'preview', quotation: q, kind: 'quote' }) },
      { key: 'share', label: 'Share', icon: <Share2 className="size-4" />, onSelect: () => setModal({ type: 'share', quotation: q, kind: 'quote' }) },
      { key: 'duplicate', label: 'Duplicate', icon: <Copy className="size-4" />, disabled: action.isPending, onSelect: () => run(q, 'duplicate') },
    ];
    if (!invoiced && q.status !== 'accepted') {
      items.push({ key: 'accept', label: 'Mark as accepted', icon: <CircleCheckBig className="size-4" />, disabled: action.isPending, onSelect: () => run(q, 'accept') });
    }
    if (q.status === 'accepted') {
      items.push({ key: 'convert', label: 'Convert to invoice', icon: <Receipt className="size-4" />, disabled: action.isPending, onSelect: () => setModal({ type: 'convert', quotation: q }) });
    }
    if (invoiced) {
      items.push(
        { key: 'inv-view', label: 'View invoice', icon: <Receipt className="size-4" />, onSelect: () => setModal({ type: 'preview', quotation: q, kind: 'invoice' }) },
        { key: 'inv-share', label: 'Share invoice', icon: <Send className="size-4" />, onSelect: () => setModal({ type: 'share', quotation: q, kind: 'invoice' }) },
        { key: 'inv-download', label: 'Download invoice', icon: <Download className="size-4" />, disabled: download.isPending, onSelect: () => downloadPdf(q, 'invoice') },
        { key: 'inv-print', label: 'Print invoice', icon: <Printer className="size-4" />, disabled: printer.isPending, onSelect: () => printPdf(q, 'invoice') },
        { key: 'inv-pay', label: 'Record payment', icon: <Wallet className="size-4" />, onSelect: () => setModal({ type: 'payment', quotation: q }) }
      );
    }
    items.push(
      { key: 'print', label: invoiced ? 'Print quote' : 'Print', icon: <Printer className="size-4" />, disabled: printer.isPending, onSelect: () => printPdf(q, 'quote') },
      { key: 'download', label: invoiced ? 'Download quote PDF' : 'Download PDF', icon: <Download className="size-4" />, disabled: download.isPending, onSelect: () => downloadPdf(q, 'quote') },
      { key: 'delete', label: 'Delete', icon: <Trash2 className="size-4" />, tone: 'danger', onSelect: () => setModal({ type: 'delete', quotation: q }) }
    );
    return items;
  }

  const expiryCell = (q: Quotation) => {
    if (q.status === 'invoiced') {
      return (
        <span className="block text-xs text-ink-muted">
          Due {formatDate(q.invoice?.dueDate ?? null)}
          {q.invoice && q.invoice.balanceDue > 0 ? <span className="block font-medium text-danger">{formatInr(q.invoice.balanceDue)} due</span> : <span className="block font-medium text-success">Paid</span>}
        </span>
      );
    }
    return <span className={cn('text-xs', q.status === 'expired' ? 'font-medium text-warning' : 'text-ink-muted')}>{q.expirationDate ? formatDate(q.expirationDate) : '—'}</span>;
  };

  return (
    <>
      <PageHeader
        title="Quotations"
        description="Price quotes for courses and services — share, accept and convert to invoices."
        actions={
          <>
            <RefreshButton queryKeys={[queryKeys.quotations.all]} />
            <Button variant="secondary" onClick={() => setModal({ type: 'taxes' })}>
              <Settings2 className="size-4" aria-hidden />
              Tax rates
            </Button>
            <Button onClick={() => setModal({ type: 'editor', id: null })}>
              <FilePlus2 className="size-4" aria-hidden />
              Create quote
            </Button>
          </>
        }
      />

      <section aria-label="Quotation overview" className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {KPIS.map((k) => (
          <KpiCard
            key={k.key}
            label={k.label}
            hint={k.key === 'invoiced' ? (stats.data ? `${formatInr(stats.data.invoicedValue)} billed` : 'Converted quotes') : k.hint}
            icon={k.icon}
            tone={k.tone}
            value={stats.data?.[k.key] ?? null}
            isLoading={stats.isPending}
            error={stats.error}
            active={status === k.status && (k.status !== '' || !filtered)}
            onClick={() => applyStatus(k.status)}
          />
        ))}
      </section>

      <Card className="min-w-0">
        <div className="flex flex-col gap-3 border-b border-line p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-ink">{status ? `${quoteStatusLabel(status)} quotes` : 'All quotes'}</h2>
            <p className="text-xs text-ink-muted">Newest first. Open the ⋯ menu for preview, sharing, invoicing and PDFs.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative min-w-0 sm:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
              <Input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Quote #, title, customer or company"
                className="pl-9"
                aria-label="Search quotes"
              />
            </div>
            <Select value={status} onChange={(e) => applyStatus(e.target.value as QuoteStatus | '')} className="sm:w-40" aria-label="Filter by status">
              <option value="">Any status</option>
              {QUOTE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {quoteStatusLabel(s)}
                </option>
              ))}
            </Select>
            {filtered ? (
              <Button
                variant="ghost"
                onClick={() => {
                  setSearch('');
                  applyStatus('');
                }}
              >
                <X className="size-4" aria-hidden />
                Clear
              </Button>
            ) : null}
          </div>
        </div>

        {list.isError ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : !list.isPending && !rows.length ? (
          <EmptyState
            icon={<FileText className="size-5" aria-hidden />}
            title={filtered ? 'No quotes match these filters' : 'No quotes yet'}
            description={filtered ? 'Try another search or status.' : 'Create your first price quote for a customer.'}
            action={
              filtered ? undefined : (
                <Button onClick={() => setModal({ type: 'editor', id: null })}>
                  <FilePlus2 className="size-4" aria-hidden />
                  Create quote
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="relative hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="whitespace-nowrap border-b border-line bg-surface-2/60 text-[11px] font-medium uppercase tracking-wide text-ink-muted">
                  <tr>
                    <th scope="col" className="py-2.5 pl-5 pr-3">Quote</th>
                    <th scope="col" className="px-3 py-2.5">Title</th>
                    <th scope="col" className="px-3 py-2.5">Customer</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Total</th>
                    <th scope="col" className="px-3 py-2.5">Status</th>
                    <th scope="col" className="px-3 py-2.5">Expires / Due</th>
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
                            <Skeleton className="h-4 w-12" />
                            <Skeleton className="mt-1.5 h-3 w-20" />
                          </td>
                          <td className="px-3 py-3.5">
                            <Skeleton className="h-4 w-48" />
                          </td>
                          <td className="px-3 py-3.5">
                            <Skeleton className="h-4 w-32" />
                          </td>
                          <td className="px-3 py-3.5">
                            <Skeleton className="ml-auto h-4 w-20" />
                          </td>
                          <td className="px-3 py-3.5">
                            <Skeleton className="h-5 w-16" />
                          </td>
                          <td className="px-3 py-3.5">
                            <Skeleton className="h-4 w-20" />
                          </td>
                          <td className="py-3.5 pl-3 pr-5" />
                        </tr>
                      ))
                    : rows.map((q) => (
                        <tr key={q.id} className="group transition-colors hover:bg-surface-2/50">
                          <td className="whitespace-nowrap py-3.5 pl-5 pr-3">
                            <button type="button" onClick={() => setModal({ type: 'preview', quotation: q, kind: 'quote' })} className="text-left">
                              <span className="block font-mono text-[13px] font-semibold text-ink group-hover:text-primary">{q.quoteLabel}</span>
                              <span className="block text-[11px] text-ink-subtle">{formatDate(q.issueDate)}</span>
                            </button>
                          </td>
                          <td className="w-1/3 max-w-0 px-3 py-3.5">
                            <button
                              type="button"
                              onClick={() => (q.status === 'invoiced' ? setModal({ type: 'preview', quotation: q, kind: 'invoice' }) : setModal({ type: 'editor', id: q.id }))}
                              className="block w-full truncate text-left font-medium text-ink hover:text-primary"
                            >
                              {q.title}
                            </button>
                            <span className="block truncate text-[11px] text-ink-subtle">
                              {q.items.length} {q.items.length === 1 ? 'item' : 'items'}
                              {q.items[0] ? ` · ${q.items[0].name}` : ''}
                            </span>
                          </td>
                          <td className="w-1/4 max-w-0 px-3 py-3.5">
                            <span className="block truncate text-ink">{q.customer?.fullName ?? '—'}</span>
                            <span className="block truncate text-xs text-ink-muted">{q.customer?.company || q.customer?.email}</span>
                          </td>
                          <td className="w-px whitespace-nowrap px-3 py-3.5 text-right font-semibold tabular-nums text-ink">{formatInr(q.total)}</td>
                          <td className="w-px whitespace-nowrap px-3 py-3.5">
                            <QuoteStatusBadge status={q.status} />
                            {q.invoice ? <span className="mt-0.5 block font-mono text-[11px] text-ink-subtle">INV {q.invoice.invoiceLabel}</span> : null}
                          </td>
                          <td className="w-px whitespace-nowrap px-3 py-3.5">{expiryCell(q)}</td>
                          <td className="w-px py-3.5 pl-3 pr-5 text-right">
                            <ActionMenu label={`Actions for quote ${q.quoteLabel}`} items={actionsFor(q)} />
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
                      <Skeleton className="h-4 w-36" />
                      <Skeleton className="h-3 w-52" />
                    </li>
                  ))
                : rows.map((q) => (
                    <li key={q.id} className="flex items-start gap-2 p-4">
                      <button type="button" onClick={() => setModal({ type: 'preview', quotation: q, kind: 'quote' })} className="block min-w-0 flex-1 space-y-1.5 text-left">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium text-ink">
                            <span className="font-mono text-ink-muted">{q.quoteLabel}</span> {q.title}
                          </span>
                          <span className="shrink-0 text-sm font-semibold tabular-nums text-ink">{formatInr(q.total)}</span>
                        </span>
                        <span className="block truncate text-xs text-ink-muted">{q.customer?.fullName}</span>
                        <span className="flex flex-wrap items-center gap-1.5">
                          <QuoteStatusBadge status={q.status} />
                          {expiryCell(q)}
                        </span>
                      </button>
                      <ActionMenu label={`Actions for quote ${q.quoteLabel}`} items={actionsFor(q)} />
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

      {modal?.type === 'editor' ? (
        <QuoteEditor
          key={modal.id ?? 'new'}
          quotationId={modal.id}
          onClose={() => setModal(null)}
          onSaved={(q, preview) => setModal(preview ? { type: 'preview', quotation: q, kind: 'quote' } : null)}
        />
      ) : null}
      {modal?.type === 'preview' ? <PdfPreviewDialog key={`${modal.quotation.id}-${modal.kind}`} quotation={modal.quotation} kind={modal.kind} onClose={() => setModal(null)} /> : null}
      {modal?.type === 'share' ? <ShareDialog quotation={modal.quotation} kind={modal.kind} onClose={() => setModal(null)} /> : null}
      {modal?.type === 'payment' ? <PaymentDialog quotation={modal.quotation} onClose={() => setModal(null)} /> : null}
      <TaxManagerDialog open={modal?.type === 'taxes'} onClose={() => setModal(null)} />
      <ConfirmDialog
        open={modal?.type === 'convert'}
        tone="primary"
        title="Convert to invoice?"
        description={
          modal?.type === 'convert' ? (
            <>
              Quote <strong className="text-ink">{modal.quotation.quoteLabel}</strong> for {formatInr(modal.quotation.total)} becomes an invoice with its own number and a due date
              based on <strong className="text-ink">{modal.quotation.paymentTermsLabel}</strong>. The quote can no longer be edited afterwards.
            </>
          ) : null
        }
        confirmLabel="Create invoice"
        loading={action.isPending}
        onCancel={() => setModal(null)}
        onConfirm={() => modal?.type === 'convert' && run(modal.quotation, 'convert')}
      />
      <ConfirmDialog
        open={modal?.type === 'delete'}
        title="Delete quote?"
        description={
          modal?.type === 'delete' ? (
            <>
              <strong className="text-ink">
                {modal.quotation.quoteLabel} · {modal.quotation.title}
              </strong>{' '}
              will be removed from the list{modal.quotation.invoice ? ', along with its invoice' : ''}. Shared links stop working.
            </>
          ) : null
        }
        confirmLabel="Delete quote"
        loading={remove.isPending}
        onCancel={() => setModal(null)}
        onConfirm={() =>
          modal?.type === 'delete' &&
          remove.mutate(modal.quotation.id, {
            onSuccess: () => {
              toast.success('Quote deleted');
              setModal(null);
            },
            onError: (err) => toast.error('Could not delete quote', normalizeApiError(err).message),
          })
        }
      />
    </>
  );
}
