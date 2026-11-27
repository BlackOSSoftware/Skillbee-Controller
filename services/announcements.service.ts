import { apiClient } from '@/lib/api-client';
import { compactParams } from '@/lib/compact-params';
import type { ApiEnvelope } from '@/types/api';
import type {
  Announcement,
  AnnouncementListParams,
  AnnouncementsResponse,
  CreateAnnouncementInput,
  UpdateAnnouncementInput,
} from '@/types/announcements';

export const announcementsService = {
  async list(params: AnnouncementListParams): Promise<AnnouncementsResponse> {
    const res = await apiClient.get<AnnouncementsResponse>('/admin/announcements', { params: compactParams(params) });
    return { data: res.data.data, pagination: res.data.pagination };
  },

  async get(id: string): Promise<Announcement> {
    const res = await apiClient.get<ApiEnvelope<Announcement>>(`/admin/announcements/${id}`);
    return res.data.data;
  },

  async create(input: CreateAnnouncementInput): Promise<Announcement> {
    const res = await apiClient.post<ApiEnvelope<Announcement>>('/admin/announcements', input);
    return res.data.data;
  },

  async update(id: string, input: UpdateAnnouncementInput): Promise<Announcement> {
    const res = await apiClient.patch<ApiEnvelope<Announcement>>(`/admin/announcements/${id}`, input);
    return res.data.data;
  },

  async remove(id: string): Promise<Announcement> {
    const res = await apiClient.delete<ApiEnvelope<Announcement>>(`/admin/announcements/${id}`);
    return res.data.data;
  },
};
