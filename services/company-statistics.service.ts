import { apiClient } from '@/lib/api-client';
import type { ApiEnvelope } from '@/types/api';
import type { CompanyStatistics, UpdateCompanyStatisticsInput } from '@/types/company-statistics';

export const companyStatisticsService = {
  /** GET /admin/company-statistics — full admin object. */
  async getAdmin(): Promise<CompanyStatistics> {
    const res = await apiClient.get<ApiEnvelope<CompanyStatistics>>('/admin/company-statistics');
    return res.data.data;
  },
  /** PUT /admin/company-statistics — replace all six counters. */
  async updateAdmin(input: UpdateCompanyStatisticsInput): Promise<CompanyStatistics> {
    const res = await apiClient.put<ApiEnvelope<CompanyStatistics>>('/admin/company-statistics', input);
    return res.data.data;
  },
};
