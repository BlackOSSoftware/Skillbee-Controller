'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { saveBlob } from '@/lib/download';
import { queryKeys } from '@/lib/query-keys';
import { quotationsService } from '@/services/quotations.service';
import { usersService } from '@/services/users.service';
import type { QuoteCustomerInput, QuoteDocKind, QuoteTaxInput, Quotation, QuotationInput, QuotationListParams, SendQuoteInput } from '@/types/quotations';

export function useQuotationList(params: QuotationListParams) {
  return useQuery({
    queryKey: queryKeys.quotations.list(params),
    queryFn: () => quotationsService.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useQuotationStats() {
  return useQuery({ queryKey: queryKeys.quotations.stats(), queryFn: () => quotationsService.stats() });
}

export function useQuotation(id: string | null) {
  return useQuery({
    queryKey: queryKeys.quotations.detail(id ?? ''),
    queryFn: () => quotationsService.get(id as string),
    enabled: Boolean(id),
  });
}

export function useQuotationDefaults() {
  return useQuery({ queryKey: queryKeys.quotations.defaults(), queryFn: () => quotationsService.defaults(), staleTime: 10 * 60_000 });
}

export function useQuoteCourses() {
  return useQuery({ queryKey: queryKeys.quotations.courses(), queryFn: () => quotationsService.courses(), staleTime: 5 * 60_000 });
}

export function useQuoteTaxes() {
  return useQuery({ queryKey: queryKeys.quotations.taxes(), queryFn: () => quotationsService.taxes() });
}

export function useQuoteCustomers(search: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.quotations.customers(search),
    queryFn: () => quotationsService.customers(search),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useQuoteEmailDefaults(id: string, kind: QuoteDocKind, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.quotations.emailDefaults(id, kind),
    queryFn: () => quotationsService.emailDefaults(id, kind),
    enabled,
    staleTime: 0,
  });
}

/** Any change to a quote moves it between status tabs and counters. */
function useApplyQuotation() {
  const queryClient = useQueryClient();
  return (q?: Quotation) => {
    if (q) queryClient.setQueryData(queryKeys.quotations.detail(q.id), q);
    queryClient.invalidateQueries({ queryKey: queryKeys.quotations.lists() });
    queryClient.invalidateQueries({ queryKey: queryKeys.quotations.stats() });
  };
}

export function useSaveQuotation() {
  const apply = useApplyQuotation();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: QuotationInput }) =>
      id ? quotationsService.update(id, input) : quotationsService.create(input),
    onSuccess: (q) => apply(q),
  });
}

type QuoteAction = 'duplicate' | 'accept' | 'convert';

export function useQuotationAction() {
  const apply = useApplyQuotation();
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: QuoteAction }) => {
      if (action === 'duplicate') return quotationsService.duplicate(id);
      if (action === 'accept') return quotationsService.accept(id);
      return quotationsService.convertToInvoice(id);
    },
    onSuccess: (q) => apply(q),
  });
}

export function useDeleteQuotation() {
  const apply = useApplyQuotation();
  return useMutation({ mutationFn: (id: string) => quotationsService.remove(id), onSuccess: () => apply() });
}

export function useRecordPayment() {
  const apply = useApplyQuotation();
  return useMutation({
    mutationFn: ({ id, amountPaid }: { id: string; amountPaid: number }) => quotationsService.recordPayment(id, amountPaid),
    onSuccess: (q) => apply(q),
  });
}

export function useShareLink() {
  const apply = useApplyQuotation();
  return useMutation({
    mutationFn: ({ id, kind }: { id: string; kind: QuoteDocKind }) => quotationsService.shareLink(id, kind),
    onSuccess: (r) => apply(r.quotation),
  });
}

export function useSendQuotation() {
  const apply = useApplyQuotation();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: SendQuoteInput }) => quotationsService.send(id, input),
    onSuccess: (r) => apply(r.quotation),
  });
}

/** Same naming as the backend's Content-Disposition filename. */
export function pdfFallbackName(q: Quotation, kind: QuoteDocKind) {
  const serial = kind === 'invoice' ? `Invoice-${String(q.invoice?.invoiceNumber ?? '').padStart(7, '0')}` : `Quote-${q.quoteNumber}`;
  const slug = q.title.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 50);
  return `SkillBee-${serial}${slug ? `-${slug}` : ''}.pdf`;
}

export function useQuotationPdf() {
  return useMutation({
    mutationFn: ({ quotation, kind }: { quotation: Quotation; kind: QuoteDocKind }) =>
      quotationsService.pdf(quotation.id, kind, pdfFallbackName(quotation, kind)),
  });
}

export function useDownloadQuotationPdf() {
  return useMutation({
    mutationFn: async ({ quotation, kind }: { quotation: Quotation; kind: QuoteDocKind }) =>
      saveBlob(await quotationsService.pdf(quotation.id, kind, pdfFallbackName(quotation, kind))),
  });
}

/* --------------------------------- Taxes --------------------------------- */

export function useSaveTax() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: Partial<QuoteTaxInput> }) =>
      id ? quotationsService.updateTax(id, input) : quotationsService.createTax(input as QuoteTaxInput),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.quotations.taxes() }),
  });
}

export function useDeleteTax() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => quotationsService.deleteTax(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.quotations.taxes() }),
  });
}

/* ------------------------------- Customers ------------------------------- */

/** Admin staff a customer can be assigned to. */
export function useQuoteAssignees() {
  return useQuery({
    queryKey: [...queryKeys.quotations.all, 'assignees'],
    queryFn: async () => {
      const lists = await Promise.all(
        ['super_admin', 'admin'].map((role) => usersService.list({ role, status: 'active', limit: 100 }).catch(() => null))
      );
      return lists
        .flatMap((l) => l?.users ?? [])
        .map((u) => ({ id: u.id, name: [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email, email: u.email }));
    },
    staleTime: 10 * 60_000,
  });
}

export function useSaveQuoteCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: QuoteCustomerInput }) =>
      id ? quotationsService.updateCustomer(id, input) : quotationsService.createCustomer(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...queryKeys.quotations.all, 'customers'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.quotations.lists() });
    },
  });
}
