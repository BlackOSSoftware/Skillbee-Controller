'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input } from '@/components/ui/input';
import { normalizeApiError } from '@/lib/api-error';
import { useToast } from '@/providers/toast-provider';
import type { Quotation } from '@/types/quotations';
import { formatInr } from '../display';
import { useRecordPayment } from '../hooks';

export function PaymentDialog({ quotation, onClose }: { quotation: Quotation; onClose: () => void }) {
  const toast = useToast();
  const record = useRecordPayment();
  const [amount, setAmount] = useState(String(quotation.invoice?.amountPaid ?? 0));
  const value = Number(amount);
  const invalid = amount === '' || Number.isNaN(value) || value < 0;
  const balance = Math.round((quotation.total - (invalid ? 0 : value)) * 100) / 100;

  function submit() {
    if (invalid) return;
    record.mutate(
      { id: quotation.id, amountPaid: value },
      {
        onSuccess: (q) => {
          toast.success('Payment recorded', `Balance due ${formatInr(q.invoice?.balanceDue)}`);
          onClose();
        },
        onError: (err) => toast.error('Could not record payment', normalizeApiError(err).message),
      }
    );
  }

  return (
    <Dialog
      open
      onClose={onClose}
      busy={record.isPending}
      size="sm"
      title={`Record payment · Invoice ${quotation.invoice?.invoiceLabel ?? ''}`}
      description="Total amount received so far. It appears as Amount Paid and Balance Due on the invoice."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={record.isPending}>
            Cancel
          </Button>
          <Button onClick={submit} loading={record.isPending} disabled={invalid}>
            Save payment
          </Button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="space-y-4"
      >
        <dl className="grid grid-cols-2 gap-3 rounded-lg bg-surface-2/60 p-3 text-sm">
          <div>
            <dt className="text-xs text-ink-muted">Invoice total</dt>
            <dd className="font-semibold tabular-nums text-ink">{formatInr(quotation.total)}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Balance after this</dt>
            <dd className={balance > 0 ? 'font-semibold tabular-nums text-danger' : 'font-semibold tabular-nums text-success'}>{formatInr(balance)}</dd>
          </div>
        </dl>
        <Field id="pay-amount" label="Amount paid (₹)" required error={invalid ? 'Enter an amount of 0 or more' : undefined}>
          <div className="flex gap-2">
            <Input
              id="pay-amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))}
              inputMode="decimal"
              className="tabular-nums"
              aria-invalid={invalid}
              aria-describedby="pay-amount-msg"
              autoFocus
            />
            <Button variant="secondary" onClick={() => setAmount(String(quotation.total))} className="shrink-0">
              Paid in full
            </Button>
          </div>
        </Field>
      </form>
    </Dialog>
  );
}
