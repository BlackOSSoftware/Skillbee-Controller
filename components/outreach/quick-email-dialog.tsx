'use client';

import { Mail, MessageCircle, PenLine, Send, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/input';
import { normalizeApiError } from '@/lib/api-error';
import { cn } from '@/lib/cn';
import { buildWhatsappUrl } from '@/lib/whatsapp';
import { useToast } from '@/providers/toast-provider';
import { directEmailService } from '@/services/email.service';

export interface QuickEmailTemplate {
  id: string;
  label: string;
  description: string;
  subject: string;
  message: string;
}

export interface QuickEmailRecipient {
  name: string;
  email: string;
  phone?: string | null;
  reference?: string;
  topic?: string;
  contextType: 'enquiry' | 'course_application' | 'instructor_application' | 'general';
  contextId?: string;
}

/** Predefined editable templates for Website Enquiries & Course Applications. */
export function buildEnquiryEmailTemplates(r: {
  name: string;
  topic?: string;
  reference?: string;
}): QuickEmailTemplate[] {
  const name = r.name?.trim() || 'there';
  const topic = r.topic?.trim() || 'our SkillBee programs';
  const refLine = r.reference ? ` (Ref: ${r.reference})` : '';

  return [
    {
      id: 'followup',
      label: 'Initial Follow-up',
      description: 'Acknowledge enquiry & offer assistance',
      subject: `Following up on your enquiry — ${topic}`,
      message: `Thank you for reaching out to SkillBee regarding "${topic}"${refLine}.

Our counseling team has reviewed your enquiry and would love to help you with all the details you need. Could you please share a convenient time for a quick call, or reply directly to this email with any specific questions?

Looking forward to assisting you on your learning journey!`,
    },
    {
      id: 'course_details',
      label: 'Course & Fee Details',
      description: 'Share program info, batches & fees',
      subject: `Program details & upcoming batch info — ${topic}`,
      message: `Thank you for your interest in ${topic} at SkillBee!

Here is what we can help you with right away:
• Complete course curriculum & hands-on project overview
• Upcoming live batch schedule & recorded access details
• Fee structure, available discounts & enrollment steps

Reply to this email or message us on WhatsApp and our advisor will share the complete brochure and guide you through enrollment.`,
    },
    {
      id: 'callback_demo',
      label: 'Callback / Demo Invite',
      description: 'Invite for a 1-on-1 call or demo session',
      subject: `Let's schedule your 1-on-1 counseling call — SkillBee`,
      message: `We tried reaching out regarding your enquiry for "${topic}"${refLine}.

We would love to invite you for a quick 1-on-1 counseling call / demo session with our program advisor so we can understand your career goals and recommend the best learning path for you.

Please reply with your preferred date and time slot, and we will book it for you right away.`,
    },
    {
      id: 'resolved_closing',
      label: 'Thank You / Closing',
      description: 'Confirm questions answered & keep door open',
      subject: `Thank you for connecting with SkillBee${refLine}`,
      message: `It was great connecting with you regarding "${topic}".

We hope all your questions have been answered. If you need any further assistance with enrollment, batch timings, or course details, feel free to reply to this email anytime — we are always happy to help!`,
    },
  ];
}

/** Predefined editable templates for Instructor Applications. */
export function buildInstructorEmailTemplates(r: {
  name: string;
  subject?: string;
  level?: string;
}): QuickEmailTemplate[] {
  const name = r.name?.trim() || 'there';
  const subject = r.subject?.trim() || 'your area of expertise';

  return [
    {
      id: 'received_review',
      label: 'Under Review',
      description: 'Confirm application & resume received',
      subject: `Your SkillBee Instructor Application — ${subject}`,
      message: `Thank you for applying to join SkillBee as an instructor for ${subject}.

We have received your application and resume, and our academic team is currently reviewing your profile. We will get back to you shortly with the next steps.

Thank you for your interest in teaching and mentoring learners with SkillBee!`,
    },
    {
      id: 'interview_demo',
      label: 'Interview & Demo Invite',
      description: 'Shortlisted — schedule interview & demo',
      subject: `Shortlisted! Interview & Demo Session — SkillBee Instructor (${subject})`,
      message: `Congratulations ${name}! We are pleased to inform you that your instructor application for ${subject} has been shortlisted.

As the next step, we would like to schedule a brief interaction and a 15-minute teaching demo session with our academic team.

Please reply to this email with 2–3 convenient date and time slots this week so we can send over the meeting invite.`,
    },
    {
      id: 'more_info',
      label: 'More Info Needed',
      description: 'Request availability or syllabus details',
      subject: `Additional details needed for your SkillBee Instructor Application`,
      message: `Thank you for applying to teach ${subject} at SkillBee.

To proceed with our review, could you please share a few additional details?
• Your weekly availability (weekday evenings / weekends)
• A brief outline of topics you would like to cover
• Any prior training, mentoring, or live-session experience

Simply reply to this email whenever convenient.`,
    },
    {
      id: 'approved_onboarding',
      label: 'Approved & Onboarding',
      description: 'Welcome aboard & onboarding next steps',
      subject: `Welcome to SkillBee! Your Instructor Application is Approved`,
      message: `We are thrilled to welcome you to the SkillBee instructor community for ${subject}!

Your application has been approved. Our onboarding coordinator will reach out shortly with your instructor portal access, course planning guidelines, and batch schedule details.

We look forward to building impactful learning experiences together!`,
    },
  ];
}

export function QuickEmailDialog({
  recipient,
  templates,
  onClose,
}: {
  recipient: QuickEmailRecipient;
  templates: QuickEmailTemplate[];
  onClose: () => void;
}) {
  const toast = useToast();
  const [selectedId, setSelectedId] = useState<string>(templates[0]?.id ?? 'custom');
  const [subject, setSubject] = useState<string>(templates[0]?.subject ?? '');
  const [message, setMessage] = useState<string>(templates[0]?.message ?? '');
  const [sending, setSending] = useState(false);

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === selectedId) ?? null,
    [templates, selectedId]
  );

  useEffect(() => {
    if (templates[0]) {
      setSelectedId(templates[0].id);
      setSubject(templates[0].subject);
      setMessage(templates[0].message);
    } else {
      setSelectedId('custom');
      setSubject('');
      setMessage('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipient.email, recipient.contextId]);

  function pickTemplate(id: string) {
    setSelectedId(id);
    if (id === 'custom') {
      setSubject('');
      setMessage('');
      return;
    }
    const tpl = templates.find((t) => t.id === id);
    if (tpl) {
      setSubject(tpl.subject);
      setMessage(tpl.message);
    }
  }

  async function handleSend() {
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();
    if (!cleanSubject) {
      toast.error('Subject required', 'Please enter an email subject.');
      return;
    }
    if (!cleanMessage) {
      toast.error('Message required', 'Please enter an email message.');
      return;
    }

    setSending(true);
    try {
      await directEmailService.send({
        to: recipient.email,
        recipientName: recipient.name,
        subject: cleanSubject,
        message: cleanMessage,
        contextType: recipient.contextType,
        contextId: recipient.contextId,
      });
      toast.success('Email sent', `Email queued for ${recipient.name} (${recipient.email}).`);
      onClose();
    } catch (e) {
      toast.error('Could not send email', normalizeApiError(e).message);
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Send email to ${recipient.name}`}
      description="Choose a predefined template and edit it, or write a custom email."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={sending}>
            Cancel
          </Button>
          <Button onClick={handleSend} loading={sending} disabled={sending || !subject.trim() || !message.trim()}>
            <Send className="size-4" aria-hidden />
            Send email
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Recipient summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface-2/60 px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink">{recipient.name}</p>
            <p className="truncate text-xs text-ink-muted">{recipient.email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {recipient.reference ? <Badge tone="neutral">{recipient.reference}</Badge> : null}
            {recipient.topic ? (
              <Badge tone="brand">
                <span className="max-w-44 truncate">{recipient.topic}</span>
              </Badge>
            ) : null}
          </div>
        </div>

        {/* Template selector */}
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-subtle">
            <Sparkles className="size-3.5 text-primary" aria-hidden />
            Email template
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {templates.map((tpl) => {
              const active = selectedId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => pickTemplate(tpl.id)}
                  className={cn(
                    'rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                    active
                      ? 'border-primary bg-primary/10 text-ink'
                      : 'border-line bg-surface hover:border-line-strong hover:bg-surface-2/60 text-ink-muted'
                  )}
                >
                  <span className={cn('block text-xs font-semibold', active ? 'text-primary' : 'text-ink')}>
                    {tpl.label}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] text-ink-subtle">{tpl.description}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => pickTemplate('custom')}
              className={cn(
                'rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                selectedId === 'custom'
                  ? 'border-primary bg-primary/10 text-ink'
                  : 'border-dashed border-line bg-surface hover:border-line-strong hover:bg-surface-2/60 text-ink-muted'
              )}
            >
              <span
                className={cn(
                  'flex items-center gap-1 text-xs font-semibold',
                  selectedId === 'custom' ? 'text-primary' : 'text-ink'
                )}
              >
                <PenLine className="size-3" aria-hidden />
                Custom Email
              </span>
              <span className="mt-0.5 block truncate text-[11px] text-ink-subtle">Write your own subject & body</span>
            </button>
          </div>
        </div>

        {/* Editable subject & message */}
        <Field id="quick-email-subject" label="Subject" required>
          <Input
            id="quick-email-subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Enter email subject"
            maxLength={200}
          />
        </Field>

        <Field
          id="quick-email-message"
          label="Message"
          required
          hint={`Greeting ("Hi ${recipient.name},") and SkillBee sign-off are added automatically in the branded email.${
            selectedTemplate ? ' You can edit this template freely before sending.' : ''
          }`}
        >
          <Textarea
            id="quick-email-message"
            rows={7}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={`Write your message for ${recipient.name}...`}
            maxLength={10000}
          />
        </Field>
      </div>
    </Dialog>
  );
}

/** Compact WhatsApp + Email direct action icon buttons for table rows. */
export function OutreachActionButtons({
  name,
  phone,
  whatsappText,
  onEmail,
}: {
  name: string;
  phone?: string | null;
  whatsappText?: string;
  onEmail: () => void;
}) {
  const waUrl = buildWhatsappUrl(phone, whatsappText);

  return (
    <div className="inline-flex items-center gap-1">
      {waUrl ? (
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={`WhatsApp ${name} (${phone})`}
          aria-label={`Send WhatsApp message to ${name}`}
          className="inline-flex size-8 items-center justify-center rounded-lg border border-emerald-500/25 bg-emerald-500/10 text-emerald-600 transition-colors hover:bg-emerald-500/20 dark:text-emerald-400"
        >
          <MessageCircle className="size-4" aria-hidden />
        </a>
      ) : (
        <span
          title="No phone number available"
          className="inline-flex size-8 cursor-not-allowed items-center justify-center rounded-lg border border-line bg-surface-2/50 text-ink-subtle opacity-50"
        >
          <MessageCircle className="size-4" aria-hidden />
        </span>
      )}
      <button
        type="button"
        onClick={onEmail}
        title={`Send email to ${name}`}
        aria-label={`Send email to ${name}`}
        className="inline-flex size-8 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary transition-colors hover:bg-primary/20"
      >
        <Mail className="size-4" aria-hidden />
      </button>
    </div>
  );
}
