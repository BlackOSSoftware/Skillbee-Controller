'use client';

import { Building2, Mail, Pencil, Phone, Search, UserPlus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/states';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { cn } from '@/lib/cn';
import type { QuoteCustomer } from '@/types/quotations';
import { useQuoteCustomers } from '../hooks';
import { CustomerDialog } from './customer-dialog';

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

interface CustomerPickerProps {
  value: QuoteCustomer | null;
  onChange: (customer: QuoteCustomer | null) => void;
  error?: string;
}

export function CustomerPicker({ value, onChange, error }: CustomerPickerProps) {
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState<'create' | 'edit' | null>(null);
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const debounced = useDebouncedValue(search.trim(), 300);
  const results = useQuoteCustomers(debounced, open && !value);
  const rows = results.data ?? [];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  function pick(c: QuoteCustomer) {
    onChange(c);
    setOpen(false);
    setSearch('');
  }

  const phone = value?.phone?.number ? [value.phone.code, value.phone.number].filter(Boolean).join(' ') : '';
  const address = value ? [value.address?.city, value.address?.state, value.address?.country].filter(Boolean).join(', ') : '';

  return (
    <>
      {value ? (
        <div className="flex items-start gap-3 rounded-xl border border-primary/25 bg-linear-to-br from-primary/[0.06] to-transparent p-3.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-primary to-primary-strong text-sm font-semibold text-primary-fg">{initials(value.fullName) || '?'}</span>
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="truncate text-sm font-semibold text-ink">{value.fullName}</p>
            <p className="flex items-center gap-1.5 truncate text-xs text-ink-muted">
              <Mail className="size-3.5 shrink-0" aria-hidden />
              {value.email}
            </p>
            {phone ? (
              <p className="flex items-center gap-1.5 text-xs text-ink-muted">
                <Phone className="size-3.5 shrink-0" aria-hidden />
                {phone}
              </p>
            ) : null}
            {value.company || address ? (
              <p className="flex items-center gap-1.5 truncate text-xs text-ink-muted">
                <Building2 className="size-3.5 shrink-0" aria-hidden />
                {[value.company, address].filter(Boolean).join(' · ')}
              </p>
            ) : null}
          </div>
          <div className="flex shrink-0 gap-1">
            <Button variant="ghost" size="sm" onClick={() => setDialog('edit')}>
              <Pencil className="size-3.5" aria-hidden />
              Edit
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onChange(null)} aria-label="Change customer">
              <X className="size-3.5" aria-hidden />
              Change
            </Button>
          </div>
        </div>
      ) : (
        <div ref={boxRef} className="relative">
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
              <Input
                id="quote-customer"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setOpen(true);
                  setActive(0);
                }}
                onFocus={() => setOpen(true)}
                onKeyDown={(e) => {
                  if (!open || !rows.length) return;
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setActive((i) => (i + 1) % rows.length);
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setActive((i) => (i - 1 + rows.length) % rows.length);
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    pick(rows[active]);
                  } else if (e.key === 'Escape') {
                    e.stopPropagation();
                    setOpen(false);
                  }
                }}
                placeholder="Search existing customers by name, email, company or phone"
                className="pl-9"
                role="combobox"
                aria-expanded={open}
                aria-controls="quote-customer-list"
                aria-invalid={Boolean(error)}
                aria-describedby="quote-customer-msg"
                autoComplete="off"
              />
            </div>
            <Button variant="secondary" onClick={() => setDialog('create')} className="shrink-0">
              <UserPlus className="size-4" aria-hidden />
              Create new customer
            </Button>
          </div>
          {open ? (
            <div id="quote-customer-list" role="listbox" className="absolute inset-x-0 top-full z-20 mt-1.5 max-h-72 overflow-y-auto rounded-xl border border-line bg-surface py-1 shadow-pop">
              {results.isPending ? (
                <div className="flex justify-center p-4">
                  <Spinner label="Searching…" />
                </div>
              ) : !rows.length ? (
                <div className="px-4 py-5 text-center text-sm text-ink-muted">
                  {debounced ? 'No customers match.' : 'No customers yet.'}{' '}
                  <button type="button" className="font-medium text-primary hover:underline" onClick={() => setDialog('create')}>
                    Create one
                  </button>
                </div>
              ) : (
                rows.map((c, i) => (
                  <button
                    key={c.id}
                    type="button"
                    role="option"
                    aria-selected={i === active}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => pick(c)}
                    className={cn('flex w-full items-center gap-3 px-3 py-2 text-left', i === active ? 'bg-surface-2' : '')}
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{initials(c.fullName)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">{c.fullName}</span>
                      <span className="block truncate text-xs text-ink-muted">{[c.email, c.company].filter(Boolean).join(' · ')}</span>
                    </span>
                  </button>
                ))
              )}
            </div>
          ) : null}
        </div>
      )}
      {error ? (
        <p id="quote-customer-msg" className="mt-1 text-xs text-danger">
          {error}
        </p>
      ) : null}
      {dialog ? (
        <CustomerDialog
          open
          customer={dialog === 'edit' ? value : null}
          onClose={() => setDialog(null)}
          onSaved={(c) => {
            setDialog(null);
            pick(c);
          }}
        />
      ) : null}
    </>
  );
}
