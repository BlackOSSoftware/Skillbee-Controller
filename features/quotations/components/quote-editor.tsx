'use client';

import { BookOpen, CalendarClock, Eye, FileText, NotebookPen, Percent, Plus, Receipt, RotateCcw, Save, Settings2, Trash2, UserRound, X } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { ErrorState, Spinner } from '@/components/ui/states';
import { normalizeApiError } from '@/lib/api-error';
import { cn } from '@/lib/cn';
import { useToast } from '@/providers/toast-provider';
import { PAYMENT_TERM_KEYS, type PaymentTermKey, type QuoteCourseOption, type QuoteCustomer, type Quotation, type QuotationInput } from '@/types/quotations';
import { computeDraftTotals, formatInr, QuoteStatusBadge, taxLabel } from '../display';
import { useQuotation, useQuotationDefaults, useQuoteTaxes, useSaveQuotation } from '../hooks';
import { CoursePickerDialog } from './course-picker-dialog';
import { CustomerPicker } from './customer-picker';
import { TaxManagerDialog } from './tax-manager-dialog';

const TERM_LABELS: Record<PaymentTermKey, string> = {
  due_on_receipt: 'Due on receipt',
  net_15: 'Net 15',
  net_30: 'Net 30',
  net_60: 'Net 60',
};

const MAX_TAXES = 2;

interface LineDraft {
  key: string;
  courseId: string | null;
  name: string;
  description: string;
  price: string;
  quantity: string;
  taxIds: string[];
}

let lineSeq = 0;
const newKey = () => `line-${Date.now()}-${(lineSeq += 1)}`;

function toDateInput(value: string | Date | null | undefined) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

function plusDays(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

function Panel({ icon, title, action, children, className }: { icon: ReactNode; title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-xl border border-line/70 bg-surface p-4 shadow-card sm:p-5', className)}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2.5 text-sm font-semibold text-ink">
          <span className="flex size-7 items-center justify-center rounded-lg bg-linear-to-br from-primary/15 to-primary/5 text-primary">{icon}</span>
          {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

interface QuoteEditorProps {
  /** Omit to create a new quote. */
  quotationId?: string | null;
  onClose: () => void;
  /** Called after a successful save; `preview` asks the parent to open the PDF preview. */
  onSaved: (quotation: Quotation, preview: boolean) => void;
}

/** Loads the quote when editing, then mounts the form with its data. */
export function QuoteEditor({ quotationId, onClose, onSaved }: QuoteEditorProps) {
  const existing = useQuotation(quotationId ?? null);
  const defaults = useQuotationDefaults();
  const taxes = useQuoteTaxes();
  const loading = (quotationId && existing.isPending) || defaults.isPending || taxes.isPending;
  const error = (quotationId && existing.error) || defaults.error || taxes.error;

  if (loading || error) {
    return (
      <Dialog open onClose={onClose} size="full" title={quotationId ? 'Edit quote' : 'Create quote'}>
        {error ? (
          <ErrorState
            error={error}
            onRetry={() => {
              existing.refetch();
              defaults.refetch();
              taxes.refetch();
            }}
          />
        ) : (
          <div className="flex min-h-[50vh] items-center justify-center">
            <Spinner label="Loading quote…" />
          </div>
        )}
      </Dialog>
    );
  }

  return (
    <QuoteForm
      initial={quotationId ? (existing.data ?? null) : null}
      defaultNotes={defaults.data?.notes ?? ''}
      defaultTerms={defaults.data?.terms ?? ''}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}

interface QuoteFormProps {
  initial: Quotation | null;
  defaultNotes: string;
  defaultTerms: string;
  onClose: () => void;
  onSaved: (quotation: Quotation, preview: boolean) => void;
}

function QuoteForm({ initial, defaultNotes, defaultTerms, onClose, onSaved }: QuoteFormProps) {
  const toast = useToast();
  const save = useSaveQuotation();
  const taxQuery = useQuoteTaxes();
  const taxes = useMemo(() => taxQuery.data ?? [], [taxQuery.data]);
  const knownTaxIds = useMemo(() => new Set(taxes.map((t) => t.id)), [taxes]);

  const [title, setTitle] = useState(initial?.title ?? '');
  const [customer, setCustomer] = useState<QuoteCustomer | null>(initial?.customer ?? null);
  const [expiration, setExpiration] = useState(toDateInput(initial ? initial.expirationDate : plusDays(30)));
  const [paymentTerms, setPaymentTerms] = useState<PaymentTermKey>(initial?.paymentTerms ?? 'due_on_receipt');
  const [lines, setLines] = useState<LineDraft[]>(() =>
    (initial?.items ?? []).map((i) => ({
      key: newKey(),
      courseId: i.courseId,
      name: i.name,
      description: i.description,
      price: String(i.price),
      quantity: String(i.quantity),
      taxIds: i.taxes.map((t) => t.taxId).filter((id): id is string => Boolean(id)),
    }))
  );
  const [discountOn, setDiscountOn] = useState((initial?.discountPercent ?? 0) > 0);
  const [discount, setDiscount] = useState(initial?.discountPercent ? String(initial.discountPercent) : '');
  const [notes, setNotes] = useState(initial ? initial.notes : defaultNotes);
  const [terms, setTerms] = useState(initial ? initial.terms : defaultTerms);
  const [picker, setPicker] = useState(false);
  const [taxManager, setTaxManager] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const totals = useMemo(
    () =>
      computeDraftTotals(
        lines.map((l) => ({ price: Number(l.price) || 0, quantity: Number(l.quantity) || 0, taxIds: l.taxIds })),
        discountOn ? Number(discount) || 0 : 0,
        taxes
      ),
    [lines, discountOn, discount, taxes]
  );

  const errors = {
    title: !title.trim() ? 'Title is required' : undefined,
    customer: !customer ? 'Select or create a customer' : undefined,
    lines: !lines.length ? 'Add at least one product or service' : undefined,
    discount: discountOn && (Number(discount) < 0 || Number(discount) > 100) ? 'Discount must be between 0 and 100%' : undefined,
  };
  const lineErrors = lines.map((l) => ({
    name: !l.name.trim() ? 'Required' : undefined,
    price: l.price === '' || Number(l.price) < 0 ? 'Invalid' : undefined,
    quantity: !Number.isInteger(Number(l.quantity)) || Number(l.quantity) < 1 ? 'Min 1' : undefined,
  }));
  const hasErrors = Object.values(errors).some(Boolean) || lineErrors.some((e) => e.name || e.price || e.quantity);
  const show = <T,>(v: T) => (submitted ? v : undefined);

  const lastTaxIds = () => [...lines].reverse().find((l) => l.taxIds.length)?.taxIds.filter((id) => knownTaxIds.has(id)) ?? [];

  function addCourses(courses: QuoteCourseOption[]) {
    const inherit = lastTaxIds();
    setLines((ls) => [
      ...ls,
      ...courses.map((c) => ({ key: newKey(), courseId: c.id, name: c.title, description: c.description, price: String(c.price), quantity: '1', taxIds: inherit })),
    ]);
    setPicker(false);
  }

  function addCustomLine() {
    setLines((ls) => [...ls, { key: newKey(), courseId: null, name: '', description: '', price: '', quantity: '1', taxIds: lastTaxIds() }]);
  }

  const updateLine = (key: string, patch: Partial<LineDraft>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  function setLineTax(line: LineDraft, slot: number, taxId: string) {
    const next = [...line.taxIds];
    if (taxId) next[slot] = taxId;
    else next.splice(slot, 1);
    updateLine(line.key, { taxIds: [...new Set(next.filter(Boolean))].slice(0, MAX_TAXES) });
  }

  function submit(preview: boolean) {
    setSubmitted(true);
    if (hasErrors || !customer) {
      toast.error('Check the quote', 'Some required fields are missing or invalid.');
      return;
    }
    const input: QuotationInput = {
      title: title.trim(),
      customerId: customer.id,
      expirationDate: expiration ? new Date(`${expiration}T23:59:59`).toISOString() : null,
      paymentTerms,
      discountPercent: discountOn ? Number(discount) || 0 : 0,
      items: lines.map((l) => ({
        courseId: l.courseId,
        name: l.name.trim(),
        description: l.description.trim(),
        price: Number(l.price) || 0,
        quantity: Number(l.quantity) || 1,
        taxIds: l.taxIds.filter((id) => knownTaxIds.has(id)),
      })),
      notes,
      terms,
    };
    save.mutate(
      { id: initial?.id, input },
      {
        onSuccess: (q) => {
          toast.success(initial ? 'Quote updated' : 'Quote created', `${q.quoteLabel} · ${q.title}`);
          onSaved(q, preview);
        },
        onError: (err) => toast.error('Could not save quote', normalizeApiError(err).message),
      }
    );
  }

  const activeTaxes = taxes.filter((t) => t.isActive);

  return (
    <>
      <Dialog
        open
        onClose={onClose}
        busy={save.isPending}
        size="full"
        title={initial ? `Edit quote ${initial.quoteLabel}` : 'Create quote'}
        description={initial ? `Created ${new Date(initial.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}` : 'Build a price quote for a customer — it starts as a draft.'}
        footer={
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <div className="flex items-baseline gap-2">
              <span className="text-xs font-medium uppercase tracking-wide text-ink-muted">Total</span>
              <span className="text-xl font-bold tabular-nums text-ink">{formatInr(totals.total)}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
                Cancel
              </Button>
              <Button variant="secondary" onClick={() => submit(true)} disabled={save.isPending}>
                <Eye className="size-4" aria-hidden />
                Save & preview
              </Button>
              <Button onClick={() => submit(false)} loading={save.isPending}>
                <Save className="size-4" aria-hidden />
                {initial ? 'Save changes' : 'Save quote'}
              </Button>
            </div>
          </div>
        }
      >
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-5">
            <Panel icon={<FileText className="size-4" />} title="Quote details" action={initial ? <QuoteStatusBadge status={initial.status} /> : null}>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field id="quote-title" label="Title" required error={show(errors.title)}>
                    <Input
                      id="quote-title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      maxLength={200}
                      placeholder="e.g. Pharmaceutical Validation Training — Batch of 7"
                      aria-invalid={Boolean(show(errors.title))}
                      aria-describedby="quote-title-msg"
                      autoFocus={!initial}
                    />
                  </Field>
                </div>
                <Field id="quote-expiry" label="Expiration date" hint="Open quotes past this date show as expired.">
                  <Input id="quote-expiry" type="date" value={expiration} min={initial ? undefined : toDateInput(new Date())} onChange={(e) => setExpiration(e.target.value)} aria-describedby="quote-expiry-msg" />
                </Field>
                <Field id="quote-terms-select" label="Payment terms">
                  <Select id="quote-terms-select" value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value as PaymentTermKey)}>
                    {PAYMENT_TERM_KEYS.map((k) => (
                      <option key={k} value={k}>
                        {TERM_LABELS[k]}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            </Panel>

            <Panel icon={<UserRound className="size-4" />} title="Customer">
              <CustomerPicker value={customer} onChange={setCustomer} error={show(errors.customer)} />
            </Panel>

            <Panel
              icon={<BookOpen className="size-4" />}
              title="Products & services"
              action={
                <Button variant="ghost" size="sm" onClick={() => setTaxManager(true)}>
                  <Settings2 className="size-3.5" aria-hidden />
                  Manage taxes
                </Button>
              }
            >
              {lines.length ? (
                <div className="space-y-3">
                  <div className="hidden grid-cols-[minmax(0,1fr)_110px_72px_120px_32px] gap-3 px-1 text-[11px] font-medium uppercase tracking-wide text-ink-muted md:grid">
                    <span>Product or service</span>
                    <span className="text-right">Price (₹)</span>
                    <span className="text-right">Qty</span>
                    <span className="text-right">Line total</span>
                    <span />
                  </div>
                  {lines.map((line, index) => {
                    const le = submitted ? lineErrors[index] : { name: undefined, price: undefined, quantity: undefined };
                    const unknownTax = line.taxIds.some((id) => !knownTaxIds.has(id));
                    return (
                      <div key={line.key} className="group rounded-xl border border-line/70 bg-surface-2/25 p-3 transition-colors focus-within:border-primary/40 focus-within:bg-primary/[0.02]">
                        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_110px_72px_120px_32px] md:items-start">
                          <div className="flex min-w-0 gap-2.5">
                            <span className="mt-2.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold tabular-nums text-primary">{index + 1}</span>
                            <div className="min-w-0 flex-1 space-y-2">
                              <Input
                                value={line.name}
                                onChange={(e) => updateLine(line.key, { name: e.target.value })}
                                placeholder="Product or service name"
                                maxLength={200}
                                aria-label={`Line ${index + 1} name`}
                                aria-invalid={Boolean(le.name)}
                                className="font-medium"
                              />
                              <Textarea
                                value={line.description}
                                onChange={(e) => updateLine(line.key, { description: e.target.value })}
                                placeholder="Description (optional) — one point per line"
                                rows={3}
                                maxLength={4000}
                                aria-label={`Line ${index + 1} description`}
                                className="text-[13px]"
                              />
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-2 md:contents">
                            <label className="block">
                              <span className="mb-1 block text-[11px] text-ink-muted md:hidden">Price (₹)</span>
                              <Input
                                value={line.price}
                                onChange={(e) => updateLine(line.key, { price: e.target.value.replace(/[^\d.]/g, '') })}
                                inputMode="decimal"
                                placeholder="0.00"
                                className="text-right tabular-nums"
                                aria-label={`Line ${index + 1} price`}
                                aria-invalid={Boolean(le.price)}
                              />
                            </label>
                            <label className="block">
                              <span className="mb-1 block text-[11px] text-ink-muted md:hidden">Qty</span>
                              <Input
                                value={line.quantity}
                                onChange={(e) => updateLine(line.key, { quantity: e.target.value.replace(/\D/g, '') })}
                                inputMode="numeric"
                                className="text-right tabular-nums"
                                aria-label={`Line ${index + 1} quantity`}
                                aria-invalid={Boolean(le.quantity)}
                              />
                            </label>
                            <div>
                              <span className="mb-1 block text-[11px] text-ink-muted md:hidden">Line total</span>
                              <p className="flex h-10 items-center justify-end text-sm font-semibold tabular-nums text-ink">{formatInr(totals.lineTotals[index])}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setLines((ls) => ls.filter((l) => l.key !== line.key))}
                            className="hidden size-8 items-center justify-center self-start rounded-md text-ink-subtle hover:bg-danger/10 hover:text-danger md:mt-1 md:flex"
                            aria-label={`Remove line ${index + 1}`}
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                        <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-dashed border-line pt-2.5 md:ml-7">
                          <span className="text-xs font-medium text-ink-muted">Tax</span>
                          {Array.from({ length: MAX_TAXES }).map((_, slot) => {
                            if (slot > line.taxIds.length) return null;
                            const current = line.taxIds[slot] ?? '';
                            const options = taxes.filter((t) => (t.isActive || t.id === current) && (t.id === current || !line.taxIds.includes(t.id)));
                            return (
                              <div key={slot} className="w-44 shrink-0">
                                <Select
                                  value={knownTaxIds.has(current) ? current : ''}
                                  onChange={(e) => setLineTax(line, slot, e.target.value)}
                                  className="h-8 text-xs"
                                  aria-label={`Line ${index + 1} tax ${slot + 1}`}
                                >
                                  <option value="">{slot === 0 ? 'No tax' : '+ Add second tax'}</option>
                                  {options.map((t) => (
                                    <option key={t.id} value={t.id}>
                                      {taxLabel(t)}
                                    </option>
                                  ))}
                                </Select>
                              </div>
                            );
                          })}
                          {unknownTax ? <span className="text-[11px] text-warning">A removed tax rate was dropped from this line.</span> : null}
                          {le.name || le.price || le.quantity ? <span className="text-[11px] text-danger">Fill in the name, a valid price and quantity.</span> : null}
                          <button
                            type="button"
                            onClick={() => setLines((ls) => ls.filter((l) => l.key !== line.key))}
                            className="ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-ink-subtle hover:bg-danger/10 hover:text-danger md:hidden"
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className={cn('rounded-xl border border-dashed px-4 py-8 text-center', submitted && errors.lines ? 'border-danger/50 bg-danger/[0.03]' : 'border-field-border')}>
                  <BookOpen className="mx-auto size-6 text-ink-subtle" aria-hidden />
                  <p className="mt-2 text-sm font-medium text-ink">No products or services yet</p>
                  <p className="mt-0.5 text-xs text-ink-muted">Add one or more courses from the catalog, or a custom line.</p>
                </div>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={() => setPicker(true)}>
                  <Plus className="size-3.5" aria-hidden />
                  Add courses
                </Button>
                <Button variant="ghost" size="sm" onClick={addCustomLine}>
                  <Plus className="size-3.5" aria-hidden />
                  Custom line item
                </Button>
              </div>
              {activeTaxes.length === 0 ? <p className="mt-2 text-xs text-warning">No active tax rates — enable or add one under Manage taxes.</p> : null}
            </Panel>

            <Panel
              icon={<NotebookPen className="size-4" />}
              title="Additional info"
              action={
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setNotes(defaultNotes);
                    setTerms(defaultTerms);
                  }}
                >
                  <RotateCcw className="size-3.5" aria-hidden />
                  Reset to defaults
                </Button>
              }
            >
              <div className="grid gap-3">
                <Field id="quote-notes" label="Notes" hint="Printed on the quote and invoice — bank details, inclusions, etc.">
                  <Textarea id="quote-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={8} maxLength={10000} aria-describedby="quote-notes-msg" className="text-[13px]" />
                </Field>
                <Field id="quote-terms" label="Terms" hint="Printed on the quote.">
                  <Textarea id="quote-terms" value={terms} onChange={(e) => setTerms(e.target.value)} rows={4} maxLength={10000} aria-describedby="quote-terms-msg" className="text-[13px]" />
                </Field>
              </div>
            </Panel>
          </div>

          <aside className="lg:sticky lg:top-0 lg:self-start">
            <div className="overflow-hidden rounded-xl border border-line/70 bg-surface shadow-card">
              <div className="relative overflow-hidden bg-linear-to-br from-[#0b6391] to-[#1592ca] px-5 py-4 text-white">
                <span className="pointer-events-none absolute -right-8 -top-10 size-28 rounded-full bg-white/[0.12]" aria-hidden />
                <p className="relative flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-white/80">
                  <Receipt className="size-3.5" aria-hidden />
                  Summary
                </p>
                <p className="relative mt-1 text-[28px] font-bold leading-tight tabular-nums">{formatInr(totals.total)}</p>
                <p className="relative text-xs text-white/80">
                  {lines.length} {lines.length === 1 ? 'item' : 'items'} · {TERM_LABELS[paymentTerms]}
                </p>
              </div>
              <dl className="space-y-2.5 px-5 py-4 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-muted">Subtotal</dt>
                  <dd className="font-medium tabular-nums text-ink">{formatInr(totals.subtotal)}</dd>
                </div>

                {discountOn ? (
                  <div className="space-y-1.5 rounded-lg bg-surface-2/60 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="flex items-center gap-1.5 text-ink-muted">
                        Discount
                        <span className="relative block w-20">
                          <Input
                            value={discount}
                            onChange={(e) => setDiscount(e.target.value.replace(/[^\d.]/g, ''))}
                            inputMode="decimal"
                            className="h-7 pr-6 text-right text-xs tabular-nums"
                            aria-label="Discount percent"
                            aria-invalid={Boolean(show(errors.discount))}
                            autoFocus={!initial?.discountPercent}
                          />
                          <Percent className="pointer-events-none absolute right-1.5 top-1/2 size-3 -translate-y-1/2 text-ink-subtle" aria-hidden />
                        </span>
                      </dt>
                      <dd className="flex items-center gap-1.5 font-medium tabular-nums text-success">
                        −{formatInr(totals.discount)}
                        <button
                          type="button"
                          onClick={() => {
                            setDiscountOn(false);
                            setDiscount('');
                          }}
                          className="rounded p-0.5 text-ink-subtle hover:bg-surface-2 hover:text-ink"
                          aria-label="Remove discount"
                        >
                          <X className="size-3.5" />
                        </button>
                      </dd>
                    </div>
                    {show(errors.discount) ? <p className="text-xs text-danger">{errors.discount}</p> : null}
                  </div>
                ) : (
                  <button type="button" onClick={() => setDiscountOn(true)} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                    <Plus className="size-3.5" aria-hidden />
                    Discount
                  </button>
                )}

                <div className="border-t border-line pt-2.5">
                  <dt className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Taxes</dt>
                  {totals.taxes.length ? (
                    <dd className="space-y-1.5">
                      {totals.taxes.map((t) => (
                        <div key={`${t.name}-${t.rate}-${t.isDeduction}`} className="flex justify-between gap-3 text-[13px]">
                          <span className="text-ink-muted">
                            {t.name} ({t.rate}%)
                          </span>
                          <span className={cn('tabular-nums', t.isDeduction ? 'text-warning' : 'text-ink')}>
                            {t.isDeduction ? '−' : ''}
                            {formatInr(t.amount)}
                          </span>
                        </div>
                      ))}
                      <div className="flex justify-between gap-3 pt-0.5 text-[13px] font-medium">
                        <span className="text-ink">Tax total</span>
                        <span className="tabular-nums text-ink">{formatInr(totals.taxTotal)}</span>
                      </div>
                    </dd>
                  ) : (
                    <dd className="text-xs text-ink-subtle">No taxes applied.</dd>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
                  <dt className="font-semibold text-ink">Total price</dt>
                  <dd className="text-lg font-bold tabular-nums text-primary">{formatInr(totals.total)}</dd>
                </div>
              </dl>
              <div className="flex items-start gap-2 border-t border-line bg-surface-2/40 px-5 py-3 text-xs text-ink-muted">
                <CalendarClock className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                <span>{expiration ? `Valid until ${new Date(`${expiration}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}` : 'No expiration date'}</span>
              </div>
            </div>
          </aside>
        </div>
      </Dialog>

      <CoursePickerDialog open={picker} existing={lines.map((l) => l.courseId).filter((id): id is string => Boolean(id))} onClose={() => setPicker(false)} onAdd={addCourses} />
      <TaxManagerDialog open={taxManager} onClose={() => setTaxManager(false)} />
    </>
  );
}
