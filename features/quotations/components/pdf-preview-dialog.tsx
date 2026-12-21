'use client';

import { Download, ExternalLink, FileText, Printer } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ErrorState, Spinner } from '@/components/ui/states';
import { saveBlob, type DownloadedFile } from '@/lib/download';
import type { QuoteDocKind, Quotation } from '@/types/quotations';
import { useQuotationPdf } from '../hooks';

/** Prints a PDF blob through a hidden iframe so the browser's print dialog opens without leaving the page. */
export function printPdfBlob(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  frame.src = url;
  frame.onload = () => {
    try {
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
    } catch {
      window.open(url, '_blank', 'noopener');
    }
  };
  document.body.appendChild(frame);
  setTimeout(() => {
    frame.remove();
    URL.revokeObjectURL(url);
  }, 120_000);
}

interface PdfPreviewDialogProps {
  quotation: Quotation;
  kind: QuoteDocKind;
  onClose: () => void;
}

export function PdfPreviewDialog({ quotation, kind, onClose }: PdfPreviewDialogProps) {
  const pdf = useQuotationPdf();
  const [doc, setDoc] = useState<{ file: DownloadedFile; url: string } | null>(null);
  const { mutate } = pdf;
  const file = doc?.file ?? null;
  const url = doc?.url ?? null;

  const load = useCallback(
    () => mutate({ quotation, kind }, { onSuccess: (f) => setDoc({ file: f, url: URL.createObjectURL(f.blob) }) }),
    [mutate, quotation, kind]
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  const label = kind === 'invoice' ? `Invoice ${quotation.invoice?.invoiceLabel ?? ''}` : `Price Quote ${quotation.quoteLabel}`;

  return (
    <Dialog
      open
      onClose={onClose}
      size="full"
      title={`${label} · Preview`}
      description={quotation.title}
      toolbar={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-xs text-ink-muted">
            <FileText className="size-4 text-primary" aria-hidden />
            {file ? file.filename : 'Generating PDF…'}
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" disabled={!url} onClick={() => url && window.open(url, '_blank', 'noopener')}>
              <ExternalLink className="size-3.5" aria-hidden />
              Open in new tab
            </Button>
            <Button variant="secondary" size="sm" disabled={!file} onClick={() => file && printPdfBlob(file.blob)}>
              <Printer className="size-3.5" aria-hidden />
              Print
            </Button>
            <Button size="sm" disabled={!file} onClick={() => file && saveBlob(file)}>
              <Download className="size-3.5" aria-hidden />
              Download PDF
            </Button>
          </div>
        </div>
      }
    >
      {pdf.isError ? (
        <ErrorState error={pdf.error} onRetry={load} />
      ) : url ? (
        <iframe src={`${url}#view=FitH`} title={`${label} PDF`} className="h-full min-h-[70vh] w-full rounded-lg border border-line bg-white" />
      ) : (
        <div className="flex min-h-[60vh] items-center justify-center">
          <Spinner label="Rendering PDF…" />
        </div>
      )}
    </Dialog>
  );
}
