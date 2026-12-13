'use client';

import { useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/input';
import { normalizeApiError } from '@/lib/api-error';
import { formatDate } from '@/lib/format';
import { useToast } from '@/providers/toast-provider';
import type { Enrollment, EnrollmentRecord } from '@/types/enrollments';
import { useUpdateEnrollment } from '../hooks';

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_DAYS = 3650;

interface EnrollmentExtendDialogProps {
  enrollment: Enrollment;
  onClose: () => void;
  onUpdated?: (record: EnrollmentRecord) => void;
}

function learnerName(e: Enrollment): string {
  return e.student ? [e.student.firstName, e.student.lastName].filter(Boolean).join(' ') || e.student.email : 'Learner';
}

export function EnrollmentExtendDialog({ enrollment, onClose, onUpdated }: EnrollmentExtendDialogProps) {
  const toast = useToast();
  const update = useUpdateEnrollment();
  const inFlight = useRef(false);
  const [days, setDays] = useState('30');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const parsedDays = Number(days);
  const daysValid = Number.isInteger(parsedDays) && parsedDays >= 1 && parsedDays <= MAX_DAYS;

  /** Extend from the later of "now" and the current expiry, so active enrollments don't lose time. */
  const preview = useMemo(() => {
    if (!daysValid) return null;
    const now = Date.now();
    const current = enrollment.enrollmentExpiresAt ? new Date(enrollment.enrollmentExpiresAt).getTime() : null;
    const base = current != null && current > now ? current : now;
    return new Date(base + parsedDays * DAY_MS);
  }, [daysValid, parsedDays, enrollment.enrollmentExpiresAt]);

  const wasExpired = enrollment.status === 'expired' || (enrollment.enrollmentExpiresAt != null && new Date(enrollment.enrollmentExpiresAt).getTime() <= Date.now());

  function submit() {
    if (inFlight.current || update.isPending) return;
    if (!daysValid) {
      setError(`Enter a whole number of days between 1 and ${MAX_DAYS}.`);
      return;
    }
    if (!preview) return;
    if (reason.length > 2000) {
      setError('Reason must be 2000 characters or less.');
      return;
    }
    inFlight.current = true;
    setError(null);
    update.mutate(
      {
        id: enrollment.id,
        input: {
          enrollmentExpiresAt: preview.toISOString(),
          // Expired enrollments must be re-activated for access to resume.
          ...(enrollment.status === 'expired' ? { status: 'active' as const } : {}),
          ...(reason.trim() ? { reason: reason.trim() } : {}),
        },
      },
      {
        onSuccess: (record) => {
          toast.success('Access extended', `${learnerName(enrollment)} · ${enrollment.course?.title ?? 'course'} until ${formatDate(record.enrollmentExpiresAt)}`);
          if (onUpdated) onUpdated(record);
          else onClose();
        },
        onError: (e) => {
          const { message } = normalizeApiError(e);
          setError(message);
          toast.error('Could not extend access', message);
        },
        onSettled: () => {
          inFlight.current = false;
        },
      }
    );
  }

  return (
    <Dialog
      open
      onClose={onClose}
      busy={update.isPending}
      title="Extend course access"
      description={`${learnerName(enrollment)} · ${enrollment.course?.title ?? 'Course'}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={update.isPending}>
            Cancel
          </Button>
          <Button onClick={submit} loading={update.isPending} disabled={!daysValid}>
            Extend access
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <dl className="grid grid-cols-2 gap-3 rounded-lg border border-line p-3 text-sm">
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-ink-subtle">Current expiry</dt>
            <dd className="mt-0.5 font-medium text-ink">
              {enrollment.enrollmentExpiresAt ? formatDate(enrollment.enrollmentExpiresAt) : 'Never'}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-ink-subtle">New expiry</dt>
            <dd className="mt-0.5 font-medium text-ink">{preview ? formatDate(preview.toISOString()) : '—'}</dd>
          </div>
        </dl>
        {wasExpired ? (
          <p className="rounded-md border border-warning/25 bg-warning/10 px-3 py-2 text-xs text-warning">
            This enrollment is expired — extending access will also set its status back to active.
          </p>
        ) : null}
        <Field id="enrollment-extend-days" label="Extend by (days)" hint={`1–${MAX_DAYS} days · added to the later of today or the current expiry date`}>
          <Input
            id="enrollment-extend-days"
            type="number"
            min={1}
            max={MAX_DAYS}
            step={1}
            value={days}
            onChange={(e) => setDays(e.target.value)}
            aria-describedby="enrollment-extend-days-msg"
          />
        </Field>
        <Field id="enrollment-extend-reason" label="Reason" hint={`Optional · saved to the enrollment history (${reason.length}/2000)`}>
          <Textarea id="enrollment-extend-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Support extension request" />
        </Field>
        {error ? (
          <p className="rounded-md border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
