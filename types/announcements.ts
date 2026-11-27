import type { Paginated } from './instructors';

/** Announcement.toAdminObject() */
export interface Announcement {
  id: string;
  title: string;
  message: string;
  link: string;
  isActive: boolean;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export type AnnouncementsResponse = Paginated<Announcement>;

/** GET /admin/announcements query. */
export interface AnnouncementListParams {
  page?: number;
  limit?: number;
  search?: string;
}

/** POST /admin/announcements body. */
export interface CreateAnnouncementInput {
  title?: string;
  message: string;
  link?: string;
  isActive?: boolean;
}

/** PATCH /admin/announcements/:id — same shape, all optional. */
export type UpdateAnnouncementInput = Partial<CreateAnnouncementInput>;
