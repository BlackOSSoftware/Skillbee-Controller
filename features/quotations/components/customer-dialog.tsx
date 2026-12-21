'use client';

import { MapPin, Phone, Tag, UserRound, X } from 'lucide-react';
import { useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { normalizeApiError } from '@/lib/api-error';
import { useToast } from '@/providers/toast-provider';
import type { QuoteCustomer, QuoteCustomerInput } from '@/types/quotations';
import { useQuoteAssignees, useSaveQuoteCustomer } from '../hooks';

const PHONE_TYPES = ['mobile', 'work', 'home', 'other'];
const ADDRESS_TYPES = ['billing', 'office', 'home', 'shipping'];
const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FormState {
  firstName: string;
  lastName: string;
  email: string;
  company: string;
  phoneType: string;
  phoneCode: string;
  phoneNumber: string;
  addressType: string;
  street: string;
  street2: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  labels: string[];
  assignee: string;
  department: string;
  totalExperience: string;
  courseInterested: string;
  comments: string;
  gstNo: string;
}

function initialState(c?: QuoteCustomer | null): FormState {
  return {
    firstName: c?.firstName ?? '',
    lastName: c?.lastName ?? '',
    email: c?.email ?? '',
    company: c?.company ?? '',
    phoneType: c?.phone?.type || 'mobile',
    phoneCode: c?.phone?.code || '+91',
    phoneNumber: c?.phone?.number ?? '',
    addressType: c?.address?.type || 'billing',
    street: c?.address?.street ?? '',
    street2: c?.address?.street2 ?? '',
    city: c?.address?.city ?? '',
    state: c?.address?.state ?? '',
    zip: c?.address?.zip ?? '',
    country: c?.address?.country || 'India',
    labels: c?.labels ?? [],
    assignee: c?.assignee?.id ?? '',
    department: c?.customFields?.department ?? '',
    totalExperience: c?.customFields?.totalExperience ?? '',
    courseInterested: c?.customFields?.courseInterested ?? '',
    comments: c?.customFields?.comments ?? '',
    gstNo: c?.customFields?.gstNo ?? '',
  };
}

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-line/70 bg-surface-2/30 p-4">
      <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
        <span className="flex size-6 items-center justify-center rounded-md bg-primary/10 text-primary">{icon}</span>
        {title}
      </h3>
      {children}
    </section>
  );
}

interface CustomerDialogProps {
  open: boolean;
  customer?: QuoteCustomer | null;
  onClose: () => void;
  onSaved: (customer: QuoteCustomer) => void;
}

export function CustomerDialog({ open, customer, onClose, onSaved }: CustomerDialogProps) {
  const toast = useToast();
  const save = useSaveQuoteCustomer();
  const assignees = useQuoteAssignees();
  const [form, setForm] = useState<FormState>(() => initialState(customer));
  const [labelDraft, setLabelDraft] = useState('');
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const editing = Boolean(customer?.id);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  function addLabel() {
    const value = labelDraft.trim().replace(/,$/, '');
    if (value && !form.labels.includes(value) && form.labels.length < 20) set('labels', [...form.labels, value.slice(0, 40)]);
    setLabelDraft('');
  }

  function onLabelKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addLabel();
    } else if (e.key === 'Backspace' && !labelDraft && form.labels.length) {
      set('labels', form.labels.slice(0, -1));
    }
  }

  function validate() {
    const next: typeof errors = {};
    if (!form.firstName.trim()) next.firstName = 'First name is required';
    if (!form.email.trim()) next.email = 'Email is required';
    else if (!EMAIL_RX.test(form.email.trim())) next.email = 'Enter a valid email';
    if (form.phoneNumber.replace(/\D/g, '').length < 5) next.phoneNumber = 'Phone number is required';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function submit(e?: FormEvent) {
    e?.preventDefault();
    if (!validate()) return;
    const input: QuoteCustomerInput = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      company: form.company.trim(),
      phone: { type: form.phoneType, code: form.phoneCode.trim() || '+91', number: form.phoneNumber.trim() },
      address: {
        type: form.addressType,
        street: form.street.trim(),
        street2: form.street2.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        zip: form.zip.trim(),
        country: form.country.trim(),
      },
      labels: form.labels,
      assignee: form.assignee || null,
      customFields: {
        department: form.department.trim(),
        totalExperience: form.totalExperience.trim(),
        courseInterested: form.courseInterested.trim(),
        comments: form.comments.trim(),
        gstNo: form.gstNo.trim(),
      },
    };
    save.mutate(
      { id: customer?.id, input },
      {
        onSuccess: (saved) => {
          toast.success(editing ? 'Customer updated' : 'Customer created', saved.fullName);
          onSaved(saved);
        },
        onError: (err) => toast.error('Could not save customer', normalizeApiError(err).message),
      }
    );
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      busy={save.isPending}
      size="lg"
      title={editing ? 'Edit customer' : 'Create new customer'}
      description="Name, email and phone are required — everything else is optional."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button onClick={() => submit()} loading={save.isPending}>
            {editing ? 'Save customer' : 'Create customer'}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Section icon={<UserRound className="size-3.5" />} title="Contact">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="cust-first" label="First name" required error={errors.firstName}>
              <Input id="cust-first" value={form.firstName} onChange={(e) => set('firstName', e.target.value)} maxLength={80} aria-invalid={Boolean(errors.firstName)} aria-describedby="cust-first-msg" autoFocus />
            </Field>
            <Field id="cust-last" label="Last name">
              <Input id="cust-last" value={form.lastName} onChange={(e) => set('lastName', e.target.value)} maxLength={80} />
            </Field>
            <Field id="cust-email" label="Primary email" required error={errors.email}>
              <Input id="cust-email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} maxLength={200} aria-invalid={Boolean(errors.email)} aria-describedby="cust-email-msg" />
            </Field>
            <Field id="cust-company" label="Company">
              <Input id="cust-company" value={form.company} onChange={(e) => set('company', e.target.value)} maxLength={200} placeholder="Optional" />
            </Field>
          </div>
        </Section>

        <Section icon={<Phone className="size-3.5" />} title="Primary phone">
          <div className="grid grid-cols-[minmax(0,7rem)_minmax(0,5.5rem)_minmax(0,1fr)] gap-3">
            <Field id="cust-phone-type" label="Type">
              <Select id="cust-phone-type" value={form.phoneType} onChange={(e) => set('phoneType', e.target.value)}>
                {PHONE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t[0].toUpperCase() + t.slice(1)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="cust-phone-code" label="Code">
              <Input id="cust-phone-code" value={form.phoneCode} onChange={(e) => set('phoneCode', e.target.value)} maxLength={6} />
            </Field>
            <Field id="cust-phone" label="Phone" required error={errors.phoneNumber}>
              <Input id="cust-phone" type="tel" inputMode="tel" value={form.phoneNumber} onChange={(e) => set('phoneNumber', e.target.value)} maxLength={20} aria-invalid={Boolean(errors.phoneNumber)} aria-describedby="cust-phone-msg" />
            </Field>
          </div>
        </Section>

        <Section icon={<MapPin className="size-3.5" />} title="Address">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="cust-addr-type" label="Type">
              <Select id="cust-addr-type" value={form.addressType} onChange={(e) => set('addressType', e.target.value)}>
                {ADDRESS_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t[0].toUpperCase() + t.slice(1)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="cust-country" label="Country">
              <Input id="cust-country" value={form.country} onChange={(e) => set('country', e.target.value)} maxLength={120} />
            </Field>
            <div className="sm:col-span-2">
              <Field id="cust-street" label="Street">
                <Input id="cust-street" value={form.street} onChange={(e) => set('street', e.target.value)} maxLength={300} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field id="cust-street2" label="Street line 2" hint="Optional">
                <Input id="cust-street2" value={form.street2} onChange={(e) => set('street2', e.target.value)} maxLength={300} aria-describedby="cust-street2-msg" />
              </Field>
            </div>
            <Field id="cust-city" label="City">
              <Input id="cust-city" value={form.city} onChange={(e) => set('city', e.target.value)} maxLength={120} />
            </Field>
            <Field id="cust-state" label="State">
              <Input id="cust-state" value={form.state} onChange={(e) => set('state', e.target.value)} maxLength={120} />
            </Field>
            <Field id="cust-zip" label="Zip / Postal code">
              <Input id="cust-zip" value={form.zip} onChange={(e) => set('zip', e.target.value)} maxLength={20} />
            </Field>
          </div>
        </Section>

        <Section icon={<Tag className="size-3.5" />} title="Labels & assignment">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="cust-labels" className="mb-1.5 block text-xs font-medium text-ink">
                Labels
              </label>
              <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-md border border-field-border bg-field px-2 py-1.5 shadow-sm focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15">
                {form.labels.map((l) => (
                  <span key={l} className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
                    {l}
                    <button type="button" onClick={() => set('labels', form.labels.filter((x) => x !== l))} className="rounded hover:bg-primary/15" aria-label={`Remove label ${l}`}>
                      <X className="size-3" />
                    </button>
                  </span>
                ))}
                <input
                  id="cust-labels"
                  value={labelDraft}
                  onChange={(e) => setLabelDraft(e.target.value)}
                  onKeyDown={onLabelKey}
                  onBlur={addLabel}
                  placeholder={form.labels.length ? '' : 'Type and press Enter'}
                  className="min-w-24 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
                  maxLength={40}
                />
              </div>
            </div>
            <Field id="cust-assignee" label="Assignee">
              <Select id="cust-assignee" value={form.assignee} onChange={(e) => set('assignee', e.target.value)} disabled={assignees.isPending}>
                <option value="">Unassigned</option>
                {(assignees.data ?? []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </Section>

        <Section icon={<UserRound className="size-3.5" />} title="Custom fields">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="cust-dept" label="Department">
              <Input id="cust-dept" value={form.department} onChange={(e) => set('department', e.target.value)} maxLength={200} />
            </Field>
            <Field id="cust-exp" label="Total experience (years)">
              <Input id="cust-exp" inputMode="decimal" value={form.totalExperience} onChange={(e) => set('totalExperience', e.target.value.replace(/[^\d.]/g, ''))} maxLength={5} />
            </Field>
            <Field id="cust-course" label="Course interested">
              <Input id="cust-course" value={form.courseInterested} onChange={(e) => set('courseInterested', e.target.value)} maxLength={200} />
            </Field>
            <Field id="cust-gst" label="GST No.">
              <Input id="cust-gst" value={form.gstNo} onChange={(e) => set('gstNo', e.target.value.toUpperCase())} maxLength={200} />
            </Field>
            <div className="sm:col-span-2">
              <Field id="cust-comments" label="Comments" hint={`${form.comments.length}/200`}>
                <Textarea id="cust-comments" value={form.comments} onChange={(e) => set('comments', e.target.value)} maxLength={200} rows={2} aria-describedby="cust-comments-msg" />
              </Field>
            </div>
          </div>
        </Section>
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}
