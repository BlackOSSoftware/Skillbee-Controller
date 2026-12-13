'use client';

import { Check, Hourglass, Lock, TriangleAlert, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { normalizeApiError } from '@/lib/api-error';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format';

export type KpiTone = 'purple' | 'teal' | 'sky' | 'coral' | 'amber' | 'slate';

/** Soft gradient card with a tinted shadow (deeper in dark). Full class strings so Tailwind can see them. */
const TONES: Record<KpiTone, { card: string; ring: string; check: string }> = {
  purple: {
    card: 'from-[#7c3aed] to-[#5b21b6] shadow-[0_10px_24px_-12px_rgb(91_33_182/0.8)] dark:from-[#6d28d9] dark:to-[#4c1d95] dark:shadow-[0_10px_26px_-14px_rgb(76_29_149/0.8)]',
    ring: 'ring-[#7c3aed]/60',
    check: 'text-[#a78bfa]',
  },
  sky: {
    card: 'from-[#0284c7] to-[#4338ca] shadow-[0_10px_24px_-12px_rgb(67_56_202/0.8)] dark:from-[#0369a1] dark:to-[#3730a3] dark:shadow-[0_10px_26px_-14px_rgb(55_48_163/0.8)]',
    ring: 'ring-[#0284c7]/60',
    check: 'text-[#7dd3fc]',
  },
  coral: {
    card: 'from-[#e11d48] to-[#be123c] shadow-[0_10px_24px_-12px_rgb(190_18_60/0.8)] dark:from-[#be123c] dark:to-[#9f1239] dark:shadow-[0_10px_26px_-14px_rgb(159_18_57/0.8)]',
    ring: 'ring-[#e11d48]/60',
    check: 'text-[#fda4af]',
  },
  teal: {
    card: 'from-[#0d9488] to-[#1d4ed8] shadow-[0_10px_24px_-12px_rgb(29_78_216/0.8)] dark:from-[#0f766e] dark:to-[#1e40af] dark:shadow-[0_10px_26px_-14px_rgb(30_64_175/0.8)]',
    ring: 'ring-[#0d9488]/60',
    check: 'text-[#5eead4]',
  },
  amber: {
    card: 'from-[#d97706] to-[#c2410c] shadow-[0_10px_24px_-12px_rgb(194_65_12/0.8)] dark:from-[#b45309] dark:to-[#9a3412] dark:shadow-[0_10px_26px_-14px_rgb(154_52_18/0.8)]',
    ring: 'ring-[#d97706]/60',
    check: 'text-[#fcd34d]',
  },
  slate: {
    card: 'from-[#475569] to-[#1e293b] shadow-[0_10px_24px_-12px_rgb(30_41_59/0.8)] dark:from-[#334155] dark:to-[#0f172a] dark:shadow-[0_10px_26px_-14px_rgb(2_6_23/0.8)]',
    ring: 'ring-[#475569]/60',
    check: 'text-[#cbd5e1]',
  },
};

interface KpiCardProps {
  label: string;
  icon: LucideIcon;
  tone: KpiTone;
  value: number | string | null | undefined;
  isLoading?: boolean;
  error?: unknown;
  hint?: ReactNode;
  /** Filter cards: marks the card whose filter is applied. */
  active?: boolean;
  onClick?: () => void;
  href?: string;
  /** Replaces the value when the metric cannot be computed. */
  unavailable?: string;
  className?: string;
}

function ErrorNote({ error }: { error: unknown }) {
  const { status, message } = normalizeApiError(error);
  const Icon = status === 429 ? Hourglass : status === 403 ? Lock : TriangleAlert;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-white/20 px-1.5 py-0.5 text-xs font-medium text-white" title={message}>
      <Icon className="size-3.5" aria-hidden />
      {status === 429 ? 'Rate limited' : status === 403 ? 'No permission' : 'Failed to load'}
    </span>
  );
}

export function KpiCard({ label, icon: Icon, tone, value, isLoading, error, hint, active, onClick, href, unavailable, className }: KpiCardProps) {
  const t = TONES[tone];
  const body = (
    <>
      <span className="pointer-events-none absolute -right-8 -top-10 size-28 rounded-full bg-white/[0.14] dark:bg-white/[0.1]" aria-hidden />
      <span className="pointer-events-none absolute -bottom-14 right-6 size-32 rounded-full bg-white/[0.12] dark:bg-white/[0.08]" aria-hidden />

      <span className="relative flex items-start justify-between gap-2">
        <span className="min-w-0 text-[13px] font-semibold leading-tight text-white/90">{label}</span>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/20 text-white ring-1 ring-inset ring-white/25" aria-hidden>
          <Icon className="size-4" />
        </span>
      </span>
      <span className="relative mt-2 block min-h-8">
        {unavailable ? (
          <span className="block text-xs leading-snug text-white/85">{unavailable}</span>
        ) : isLoading ? (
          <span className="mt-1 block h-7 w-16 animate-pulse rounded bg-white/25" aria-hidden />
        ) : error ? (
          <ErrorNote error={error} />
        ) : (
          <span className="block text-[26px] font-bold tabular-nums tracking-tight text-white">
            {typeof value === 'number' ? formatNumber(value) : (value ?? '—')}
          </span>
        )}
      </span>
      {hint ? <span className="relative mt-1 block truncate text-[11px] font-medium text-white/80">{hint}</span> : null}
      {active ? (
        <span className={cn('absolute bottom-3 right-3 flex size-5 items-center justify-center rounded-full bg-white shadow-sm', t.check)} aria-hidden>
          <Check className="size-3" strokeWidth={3} />
        </span>
      ) : null}
    </>
  );

  const classes = cn(
    'group relative block min-w-0 overflow-hidden rounded-xl bg-linear-to-br p-4 text-left transition duration-200 sm:p-5',
    t.card,
    (onClick || href) && 'hover:-translate-y-0.5 hover:brightness-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:ring-primary/50',
    active && cn('ring-2 ring-offset-2 ring-offset-canvas', t.ring),
    className
  );

  if (href) {
    return (
      <Link href={href} className={classes}>
        {body}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} aria-pressed={active} className={classes}>
        {body}
      </button>
    );
  }
  return <div className={classes}>{body}</div>;
}
