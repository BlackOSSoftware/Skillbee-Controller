import { apiClient } from '@/lib/api-client';
import { compactParams } from '@/lib/compact-params';
import type { ApiEnvelope, Pagination } from '@/types/api';
import type {
  ServiceCategory,
  ServiceDetail,
  ServiceItem,
  ServiceListParams,
  ServiceSection,
  ServiceSeoListItem,
  ServiceStats,
  ServiceImageInput,
  ServicesPageSettings,
  ServiceStatus,
} from '@/types/services';

export interface ServiceInput {
  title?: string;
  slug?: string;
  shortDescription?: string;
  heroSubtitle?: string;
  heroDescription?: string;
  heroImage?: ServiceImageInput;
  heroImageAlt?: string;
  category?: string | null;
  template?: string;
  designSettings?: { accentColor?: string; heroLayout?: string };
  sections?: ServiceSection[];
  primaryCTA?: { text: string; url: string; style: string };
  secondaryCTA?: { text: string; url: string; style: string };
  relatedServices?: string[];
  isFeatured?: boolean;
  showInNavbar?: boolean;
  displayOrder?: number;
  status?: ServiceStatus;
  seo?: Record<string, unknown>;
}

export interface CategoryInput {
  name?: string;
  slug?: string;
  description?: string;
  icon?: string;
  status?: 'active' | 'inactive';
  displayOrder?: number;
}

export interface ServicesSettingsInput {
  heroHeading?: string;
  heroDescription?: string;
  heroImage?: ServiceImageInput;
  heroImageAlt?: string;
  showCategoryFilter?: boolean;
  pageSEO?: Record<string, unknown>;
}

export const servicesService = {
  async list(params: ServiceListParams) {
    const res = await apiClient.get<
      ApiEnvelope<{ services: ServiceItem[]; stats?: ServiceStats }> & { pagination: Pagination }
    >('/admin/services', { params: compactParams(params as Record<string, unknown>) });
    return {
      services: res.data.data.services,
      stats: res.data.data.stats,
      pagination: res.data.pagination,
    };
  },

  async get(id: string): Promise<ServiceDetail> {
    const res = await apiClient.get<ApiEnvelope<ServiceDetail>>(`/admin/services/${id}`);
    return res.data.data;
  },

  async create(input: ServiceInput): Promise<ServiceDetail> {
    const res = await apiClient.post<ApiEnvelope<ServiceDetail>>('/admin/services', input);
    return res.data.data;
  },

  async update(id: string, input: ServiceInput): Promise<ServiceDetail> {
    const res = await apiClient.patch<ApiEnvelope<ServiceDetail>>(`/admin/services/${id}`, input);
    return res.data.data;
  },

  async updateSections(id: string, sections: ServiceSection[]): Promise<ServiceDetail> {
    const res = await apiClient.patch<ApiEnvelope<ServiceDetail>>(`/admin/services/${id}/sections`, { sections });
    return res.data.data;
  },

  async setStatus(id: string, status: ServiceStatus): Promise<ServiceDetail> {
    const res = await apiClient.patch<ApiEnvelope<ServiceDetail>>(`/admin/services/${id}/status`, { status });
    return res.data.data;
  },

  async duplicate(id: string): Promise<ServiceDetail> {
    const res = await apiClient.post<ApiEnvelope<ServiceDetail>>(`/admin/services/${id}/duplicate`);
    return res.data.data;
  },

  async remove(id: string) {
    const res = await apiClient.delete<ApiEnvelope<{ id: string; deleted: boolean }>>(`/admin/services/${id}`);
    return res.data.data;
  },

  async reorder(items: { id: string; displayOrder: number }[]) {
    const res = await apiClient.post<ApiEnvelope<{ updated: number }>>('/admin/services/reorder', { items });
    return res.data.data;
  },

  async listCategories(): Promise<ServiceCategory[]> {
    const res = await apiClient.get<ApiEnvelope<{ categories: ServiceCategory[] }>>('/admin/services/categories/list');
    return res.data.data.categories;
  },

  async createCategory(input: CategoryInput): Promise<ServiceCategory> {
    const res = await apiClient.post<ApiEnvelope<ServiceCategory>>('/admin/services/categories', input);
    return res.data.data;
  },

  async updateCategory(id: string, input: CategoryInput): Promise<ServiceCategory> {
    const res = await apiClient.patch<ApiEnvelope<ServiceCategory>>(`/admin/services/categories/${id}`, input);
    return res.data.data;
  },

  async deleteCategory(id: string) {
    const res = await apiClient.delete<ApiEnvelope<{ id: string; deleted: boolean }>>(`/admin/services/categories/${id}`);
    return res.data.data;
  },

  async getSettings(): Promise<ServicesPageSettings> {
    const res = await apiClient.get<ApiEnvelope<ServicesPageSettings>>('/admin/services/settings/page');
    return res.data.data;
  },

  async updateSettings(input: ServicesSettingsInput): Promise<ServicesPageSettings> {
    const res = await apiClient.patch<ApiEnvelope<ServicesPageSettings>>('/admin/services/settings/page', input);
    return res.data.data;
  },

  async listForSeo(params: { page?: number; limit?: number; search?: string }) {
    const res = await apiClient.get<ApiEnvelope<ServiceSeoListItem[]> & { pagination: Pagination }>(
      '/admin/seo/services',
      { params: compactParams(params as Record<string, unknown>) }
    );
    return { services: res.data.data ?? [], pagination: res.data.pagination };
  },
};
