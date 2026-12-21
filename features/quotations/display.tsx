import { Badge, type BadgeTone } from '@/components/ui/badge';
import type { QuoteStatus, QuoteTaxBreakdown, QuoteTaxRate } from '@/types/quotations';

const STATUS_META: Record<QuoteStatus, { label: string; tone: BadgeTone }> = {
  draft: { label: 'Draft', tone: 'neutral' },
  sent: { label: 'Sent', tone: 'info' },
  accepted: { label: 'Accepted', tone: 'success' },
  invoiced: { label: 'Invoiced', tone: 'brand' },
  expired: { label: 'Expired', tone: 'warning' },
};

export function quoteStatusLabel(status: QuoteStatus) {
  return STATUS_META[status]?.label ?? status;
}

export function QuoteStatusBadge({ status }: { status: QuoteStatus }) {
  const meta = STATUS_META[status] ?? { label: status, tone: 'neutral' as const };
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatInr(value: number | null | undefined) {
  return inr.format(Number(value) || 0);
}

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export interface DraftLine {
  price: number;
  quantity: number;
  taxIds: string[];
}

/** Mirrors the backend's computeTotals: discount applies per line before tax; deductions subtract. */
export function computeDraftTotals(lines: DraftLine[], discountPercent: number, taxes: QuoteTaxRate[]) {
  const pct = Math.min(Math.max(Number(discountPercent) || 0, 0), 100);
  const byId = new Map(taxes.map((t) => [t.id, t]));
  const breakdown = new Map<string, QuoteTaxBreakdown>();
  let subtotal = 0;
  let discount = 0;
  const lineTotals = lines.map((line) => {
    const lineTotal = round2((Number(line.price) || 0) * (Number(line.quantity) || 0));
    const lineDiscount = round2((lineTotal * pct) / 100);
    subtotal += lineTotal;
    discount += lineDiscount;
    for (const id of line.taxIds) {
      const tax = byId.get(id);
      if (!tax) continue;
      const key = `${tax.name}|${tax.rate}|${tax.isDeduction ? 1 : 0}`;
      const entry = breakdown.get(key) ?? { name: tax.name, rate: tax.rate, isDeduction: tax.isDeduction, amount: 0 };
      entry.amount = round2(entry.amount + round2(((lineTotal - lineDiscount) * tax.rate) / 100));
      breakdown.set(key, entry);
    }
    return lineTotal;
  });
  const taxList = [...breakdown.values()];
  const taxTotal = round2(taxList.reduce((sum, t) => sum + (t.isDeduction ? -t.amount : t.amount), 0));
  subtotal = round2(subtotal);
  discount = round2(discount);
  return { lineTotals, subtotal, discount, discountPercent: pct, taxes: taxList, taxTotal, total: round2(subtotal - discount + taxTotal) };
}

export function taxLabel(t: Pick<QuoteTaxRate, 'name' | 'rate' | 'isDeduction'>) {
  return `${t.name} ${t.rate}%${t.isDeduction ? ' (deducted)' : ''}`;
}
