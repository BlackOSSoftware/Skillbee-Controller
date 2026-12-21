import { apiClient } from '@/lib/api-client';
import { compactParams } from '@/lib/compact-params';
import { fetchDownload, type DownloadedFile } from '@/lib/download';
import type { ApiEnvelope, Pagination } from '@/types/api';
import type {
  QuoteCourseOption,
  QuoteCustomer,
  QuoteCustomerInput,
  QuoteDocKind,
  QuoteEmailDefaults,
  QuoteTaxInput,
  QuoteTaxRate,
  Quotation,
  QuotationDefaults,
  QuotationInput,
  QuotationListParams,
  QuotationListResponse,
  QuotationStats,
  SendQuoteInput,
} from '@/types/quotations';

const BASE = '/admin/quotations';

export const quotationsService = {
  async list(params: QuotationListParams): Promise<QuotationListResponse> {
    const res = await apiClient.get<ApiEnvelope<Quotation[]> & { pagination: Pagination }>(BASE, { params: compactParams(params) });
    return { quotations: res.data.data, pagination: res.data.pagination };
  },

  async stats(): Promise<QuotationStats> {
    return (await apiClient.get<ApiEnvelope<QuotationStats>>(`${BASE}/stats`)).data.data;
  },

  async get(id: string): Promise<Quotation> {
    return (await apiClient.get<ApiEnvelope<Quotation>>(`${BASE}/${id}`)).data.data;
  },

  async create(input: QuotationInput): Promise<Quotation> {
    return (await apiClient.post<ApiEnvelope<Quotation>>(BASE, input)).data.data;
  },

  /** 409 QUOTE_INVOICED once the quote has been converted. */
  async update(id: string, input: Partial<QuotationInput>): Promise<Quotation> {
    return (await apiClient.patch<ApiEnvelope<Quotation>>(`${BASE}/${id}`, input)).data.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`${BASE}/${id}`);
  },

  async duplicate(id: string): Promise<Quotation> {
    return (await apiClient.post<ApiEnvelope<Quotation>>(`${BASE}/${id}/duplicate`)).data.data;
  },

  async accept(id: string): Promise<Quotation> {
    return (await apiClient.post<ApiEnvelope<Quotation>>(`${BASE}/${id}/accept`)).data.data;
  },

  /** 409 QUOTE_NOT_ACCEPTED unless the quote is accepted. */
  async convertToInvoice(id: string): Promise<Quotation> {
    return (await apiClient.post<ApiEnvelope<Quotation>>(`${BASE}/${id}/convert-invoice`)).data.data;
  },

  async recordPayment(id: string, amountPaid: number): Promise<Quotation> {
    return (await apiClient.patch<ApiEnvelope<Quotation>>(`${BASE}/${id}/invoice/payment`, { amountPaid })).data.data;
  },

  async pdf(id: string, kind: QuoteDocKind, fallbackName: string): Promise<DownloadedFile> {
    const result = await fetchDownload(`${BASE}/${id}/pdf?kind=${kind}`, fallbackName);
    if ('url' in result) throw new Error('Unexpected response for a PDF download');
    return result;
  },

  /** Creating a quote link marks a draft as sent. */
  async shareLink(id: string, kind: QuoteDocKind): Promise<{ url: string; quotation: Quotation }> {
    return (await apiClient.post<ApiEnvelope<{ url: string; quotation: Quotation }>>(`${BASE}/${id}/share-link`, { kind })).data.data;
  },

  async emailDefaults(id: string, kind: QuoteDocKind): Promise<QuoteEmailDefaults> {
    return (await apiClient.get<ApiEnvelope<QuoteEmailDefaults>>(`${BASE}/${id}/email-defaults`, { params: { kind } })).data.data;
  },

  /** Emails the PDF as an attachment. 503 EMAIL_NOT_CONFIGURED / 502 EMAIL_SEND_FAILED when it cannot go out. */
  async send(id: string, input: SendQuoteInput): Promise<{ sent: boolean; to: string; subject: string; quotation: Quotation }> {
    const res = await apiClient.post<ApiEnvelope<{ sent: boolean; to: string; subject: string; quotation: Quotation }>>(`${BASE}/${id}/send`, input, {
      timeout: 120_000,
    });
    return res.data.data;
  },

  async defaults(): Promise<QuotationDefaults> {
    return (await apiClient.get<ApiEnvelope<QuotationDefaults>>(`${BASE}/meta/defaults`)).data.data;
  },

  async courses(): Promise<QuoteCourseOption[]> {
    return (await apiClient.get<ApiEnvelope<QuoteCourseOption[]>>(`${BASE}/meta/courses`)).data.data;
  },

  async taxes(): Promise<QuoteTaxRate[]> {
    return (await apiClient.get<ApiEnvelope<QuoteTaxRate[]>>(`${BASE}/taxes`)).data.data;
  },

  async createTax(input: QuoteTaxInput): Promise<QuoteTaxRate> {
    return (await apiClient.post<ApiEnvelope<QuoteTaxRate>>(`${BASE}/taxes`, input)).data.data;
  },

  async updateTax(id: string, input: Partial<QuoteTaxInput>): Promise<QuoteTaxRate> {
    return (await apiClient.patch<ApiEnvelope<QuoteTaxRate>>(`${BASE}/taxes/${id}`, input)).data.data;
  },

  async deleteTax(id: string): Promise<void> {
    await apiClient.delete(`${BASE}/taxes/${id}`);
  },

  async customers(search: string, limit = 20): Promise<QuoteCustomer[]> {
    const res = await apiClient.get<ApiEnvelope<QuoteCustomer[]>>(`${BASE}/customers`, { params: compactParams({ search, limit }) });
    return res.data.data;
  },

  async createCustomer(input: QuoteCustomerInput): Promise<QuoteCustomer> {
    return (await apiClient.post<ApiEnvelope<QuoteCustomer>>(`${BASE}/customers`, input)).data.data;
  },

  async updateCustomer(id: string, input: Partial<QuoteCustomerInput>): Promise<QuoteCustomer> {
    return (await apiClient.patch<ApiEnvelope<QuoteCustomer>>(`${BASE}/customers/${id}`, input)).data.data;
  },
};
