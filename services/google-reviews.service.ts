import { apiClient } from '@/lib/api-client';
import { compactParams } from '@/lib/compact-params';
import type { ApiEnvelope, Pagination } from '@/types/api';
import type {
  GoogleIntegrationStatus,
  GoogleReviewItem,
  GoogleReviewListParams,
  GoogleSyncResult,
  UpdateGoogleSettingsInput,
} from '@/types/google-reviews';

export const googleReviewsService = {
  async getStatus(): Promise<GoogleIntegrationStatus> {
    const res = await apiClient.get<ApiEnvelope<GoogleIntegrationStatus>>('/admin/google-reviews/status');
    return res.data.data;
  },
  async getSettings(): Promise<GoogleIntegrationStatus> {
    const res = await apiClient.get<ApiEnvelope<GoogleIntegrationStatus>>('/admin/google-reviews/settings');
    return res.data.data;
  },
  async updateSettings(input: UpdateGoogleSettingsInput): Promise<GoogleIntegrationStatus> {
    const res = await apiClient.put<ApiEnvelope<GoogleIntegrationStatus>>('/admin/google-reviews/settings', input);
    return res.data.data;
  },
  async syncNow(): Promise<GoogleSyncResult> {
    const res = await apiClient.post<ApiEnvelope<GoogleSyncResult>>('/admin/google-reviews/sync');
    return res.data.data;
  },
  async listReviews(params: GoogleReviewListParams) {
    const res = await apiClient.get<ApiEnvelope<{ reviews: GoogleReviewItem[] }> & { pagination: Pagination }>('/admin/google-reviews', {
      params: compactParams(params),
    });
    return {
      reviews: res.data.data.reviews,
      pagination: res.data.pagination,
    };
  },
};
