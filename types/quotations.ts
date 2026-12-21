import type { Pagination } from './api';

export const QUOTE_STATUSES = ['draft', 'sent', 'accepted', 'invoiced', 'expired'] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const PAYMENT_TERM_KEYS = ['due_on_receipt', 'net_15', 'net_30', 'net_60'] as const;
export type PaymentTermKey = (typeof PAYMENT_TERM_KEYS)[number];

export type QuoteDocKind = 'quote' | 'invoice';

export interface QuoteCustomerPhone {
  type: string;
  code: string;
  number: string;
}

export interface QuoteCustomerAddress {
  type?: string;
  street?: string;
  street2?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
}

export interface QuoteCustomerCustomFields {
  department?: string;
  totalExperience?: string;
  courseInterested?: string;
  comments?: string;
  gstNo?: string;
}

export interface QuoteCustomer {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: QuoteCustomerPhone;
  company: string;
  address: QuoteCustomerAddress;
  labels: string[];
  assignee: { id: string; name?: string; email?: string } | null;
  customFields: QuoteCustomerCustomFields;
  createdAt: string;
  updatedAt: string;
}

export interface QuoteCustomerInput {
  firstName: string;
  lastName?: string;
  email: string;
  phone: QuoteCustomerPhone;
  company?: string;
  address?: QuoteCustomerAddress;
  labels?: string[];
  assignee?: string | null;
  customFields?: QuoteCustomerCustomFields;
}

export interface QuoteTaxRate {
  id: string;
  name: string;
  rate: number;
  /** Deductions (e.g. TDS) reduce the total instead of adding to it. */
  isDeduction: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface QuoteTaxInput {
  name: string;
  rate: number;
  isDeduction?: boolean;
  isActive?: boolean;
}

export interface QuoteLineTax {
  taxId: string | null;
  name: string;
  rate: number;
  isDeduction: boolean;
}

export interface QuoteLine {
  courseId: string | null;
  name: string;
  description: string;
  price: number;
  quantity: number;
  taxes: QuoteLineTax[];
  lineTotal: number;
}

export interface QuoteTaxBreakdown {
  name: string;
  rate: number;
  isDeduction: boolean;
  amount: number;
}

export interface QuoteInvoice {
  invoiceNumber: number;
  invoiceLabel: string;
  issueDate: string;
  dueDate: string;
  amountPaid: number;
  balanceDue: number;
  sentAt: string | null;
}

export interface Quotation {
  id: string;
  quoteNumber: number;
  quoteLabel: string;
  title: string;
  customer: QuoteCustomer | null;
  customerId: string | null;
  issueDate: string;
  expirationDate: string | null;
  paymentTerms: PaymentTermKey;
  paymentTermsLabel: string;
  items: QuoteLine[];
  discountPercent: number;
  subtotal: number;
  discount: number;
  taxes: QuoteTaxBreakdown[];
  taxTotal: number;
  total: number;
  notes: string;
  terms: string;
  /** Effective status — open quotes past their expiration date read as `expired`. */
  status: QuoteStatus;
  storedStatus: Exclude<QuoteStatus, 'expired'>;
  hasShareLink: boolean;
  sentAt: string | null;
  acceptedAt: string | null;
  lastEmailedTo: string | null;
  invoice: QuoteInvoice | null;
  createdAt: string;
  updatedAt: string;
}

export interface QuoteLineInput {
  courseId?: string | null;
  name: string;
  description?: string;
  price: number;
  quantity: number;
  taxIds: string[];
}

export interface QuotationInput {
  title: string;
  customerId: string;
  expirationDate?: string | null;
  paymentTerms?: PaymentTermKey;
  items: QuoteLineInput[];
  discountPercent?: number;
  notes?: string;
  terms?: string;
}

export interface QuotationListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: QuoteStatus;
}

export interface QuotationListResponse {
  quotations: Quotation[];
  pagination: Pagination;
}

export interface QuotationStats {
  all: number;
  draft: number;
  sent: number;
  accepted: number;
  invoiced: number;
  expired: number;
  invoicedValue: number;
}

export interface QuotationDefaults {
  notes: string;
  terms: string;
  paymentTerms: Record<PaymentTermKey, { label: string; days: number }>;
  company: {
    name: string;
    addressLines: string[];
    email: string;
    phone: string;
    companyId: string;
  };
}

export interface QuoteCourseOption {
  id: string;
  title: string;
  /** Rupees — sale price when set, else regular price. */
  price: number;
  regularPrice: number;
  courseType: string | null;
  status: string;
  description: string;
}

export interface QuoteEmailDefaults {
  subject: string;
  message: string;
  to: string;
}

export interface SendQuoteInput {
  kind: QuoteDocKind;
  to: string;
  cc?: string;
  subject?: string;
  message?: string;
}
