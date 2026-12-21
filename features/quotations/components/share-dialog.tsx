"use client";

import { Check, Copy, Info, Link2, Mail, Paperclip, Send } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/states";
import { normalizeApiError } from "@/lib/api-error";
import { useToast } from "@/providers/toast-provider";
import type {
  QuoteDocKind,
  QuoteEmailDefaults,
  Quotation,
} from "@/types/quotations";
import {
  pdfFallbackName,
  useQuoteEmailDefaults,
  useSendQuotation,
  useShareLink,
} from "../hooks";

const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface ShareDialogProps {
  quotation: Quotation;
  kind: QuoteDocKind;
  onClose: () => void;
}

/** Waits for the prefilled email content, then mounts the form with it. */
export function ShareDialog({ quotation, kind, onClose }: ShareDialogProps) {
  const defaults = useQuoteEmailDefaults(quotation.id, kind, true);
  if (defaults.isPending) {
    return (
      <Dialog
        open
        onClose={onClose}
        size="lg"
        title={`Share ${kind === "invoice" ? "invoice" : "quote"}`}
        description={quotation.title}
      >
        <div className="space-y-3">
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      </Dialog>
    );
  }
  return (
    <ShareForm
      quotation={quotation}
      kind={kind}
      onClose={onClose}
      initial={
        defaults.data ?? {
          to: quotation.customer?.email ?? "",
          subject: "",
          message: "",
        }
      }
    />
  );
}

function ShareForm({
  quotation,
  kind,
  onClose,
  initial,
}: ShareDialogProps & { initial: QuoteEmailDefaults }) {
  const toast = useToast();
  const share = useShareLink();
  const send = useSendQuotation();
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [to, setTo] = useState(initial.to);
  const [cc, setCc] = useState("");
  const [subject, setSubject] = useState(initial.subject);
  const [message, setMessage] = useState(initial.message);
  const [touched, setTouched] = useState(false);
  const isInvoice = kind === "invoice";
  const noun = isInvoice ? "invoice" : "quote";

  async function copyLink() {
    try {
      const url =
        link ?? (await share.mutateAsync({ id: quotation.id, kind })).url;
      setLink(url);
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success(
        "Link copied",
        isInvoice
          ? "Anyone with the link can view this invoice."
          : "Quote marked as sent.",
      );
    } catch (err) {
      toast.error("Could not copy link", normalizeApiError(err).message);
    }
  }

  const toError =
    touched && !EMAIL_RX.test(to.trim())
      ? "Enter a valid recipient email"
      : undefined;
  const ccError =
    touched && cc.trim() && !EMAIL_RX.test(cc.trim())
      ? "Enter a valid email"
      : undefined;

  function sendEmail() {
    setTouched(true);
    if (!EMAIL_RX.test(to.trim()) || (cc.trim() && !EMAIL_RX.test(cc.trim())))
      return;
    send.mutate(
      {
        id: quotation.id,
        input: {
          kind,
          to: to.trim(),
          cc: cc.trim() || undefined,
          subject: subject.trim() || undefined,
          message: message.trim() || undefined,
        },
      },
      {
        onSuccess: (r) => {
          toast.success(
            `${isInvoice ? "Invoice" : "Quote"} sent`,
            `Emailed to ${r.to} with the PDF attached.`,
          );
          onClose();
        },
        onError: (err) => {
          const { code, message: msg } = normalizeApiError(err);
          toast.error(
            "Email not sent",
            code === "EMAIL_NOT_CONFIGURED"
              ? "Email delivery is not configured on the server. Copy the link and share it instead."
              : msg,
          );
        },
      },
    );
  }

  const label = isInvoice
    ? `Invoice ${quotation.invoice?.invoiceLabel ?? ""}`
    : `Quote ${quotation.quoteLabel}`;

  return (
    <Dialog
      open
      onClose={onClose}
      busy={send.isPending}
      size="lg"
      title={`Share ${label}`}
      description={quotation.title}
      footer={
        <>
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={send.isPending}
          >
            Cancel
          </Button>
          <Button onClick={sendEmail} loading={send.isPending}>
            <Send className="size-4" aria-hidden />
            Send {noun}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex gap-3 rounded-xl border border-info/25 bg-info/[0.06] p-3.5 text-sm text-ink">
          <Info className="mt-0.5 size-4 shrink-0 text-info" aria-hidden />
          <p>
            {isInvoice ? (
              "Anyone with a link can view the invoice."
            ) : (
              <>
                Creating a link will change the quote status to{" "}
                <strong>Sent</strong>. Anyone with a link can view the quote.
              </>
            )}
          </p>
        </div>

        <section>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
            <Link2 className="size-4 text-primary" aria-hidden />
            Link URL
          </h3>
          <div className="flex gap-2">
            <Input
              readOnly
              value={link ?? ""}
              placeholder={`A secure ${noun} link is generated when you copy it`}
              aria-label="Share link"
              className="font-mono text-xs"
              onFocus={(e) => e.target.select()}
            />
            <Button
              variant="secondary"
              onClick={copyLink}
              loading={share.isPending}
              className="shrink-0"
            >
              {copied ? (
                <Check className="size-4 text-success" aria-hidden />
              ) : (
                <Copy className="size-4" aria-hidden />
              )}
              {copied ? "Copied" : "Copy link"}
            </Button>
          </div>
        </section>

        <section className="rounded-xl border border-line/70 bg-surface-2/30 p-4">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
            <Mail className="size-4 text-primary" aria-hidden />
            Send via email
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="share-to" label="To" required error={toError}>
              <Input
                id="share-to"
                type="email"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                aria-invalid={Boolean(toError)}
                aria-describedby="share-to-msg"
              />
            </Field>
            <Field id="share-cc" label="CC" hint="Optional" error={ccError}>
              <Input
                id="share-cc"
                type="email"
                value={cc}
                onChange={(e) => setCc(e.target.value)}
                aria-invalid={Boolean(ccError)}
                aria-describedby="share-cc-msg"
              />
            </Field>
            <div className="sm:col-span-2">
              <Field id="share-subject" label="Subject">
                <Input
                  id="share-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  maxLength={200}
                />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field id="share-message" label="Message">
                <Textarea
                  id="share-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={6}
                  maxLength={10000}
                />
              </Field>
            </div>
            <p className="flex items-center gap-2 text-xs text-ink-muted sm:col-span-2">
              <Paperclip className="size-3.5" aria-hidden />
              <span className="truncate">
                Attached: {pdfFallbackName(quotation, kind)}
              </span>
            </p>
          </div>
        </section>
      </div>
    </Dialog>
  );
}
