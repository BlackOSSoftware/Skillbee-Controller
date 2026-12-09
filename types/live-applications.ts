import type { Paginated } from './instructors';

export const LIVE_APPLICATION_STATUSES = [
  'PENDING',
  'UNDER_REVIEW',
  'CONTACTED',
  'APPROVED',
  'REJECTED',
  'CONVERTED',
] as const;
export type LiveApplicationStatus = (typeof LIVE_APPLICATION_STATUSES)[number];

export const APPLICATION_TYPES = ['LIVE_SESSION', 'PRERECORDED'] as const;
export type ApplicationType = (typeof APPLICATION_TYPES)[number];

export const APPLICATION_TYPE_LABEL: Record<ApplicationType, string> = {
  LIVE_SESSION: 'Live Session',
  PRERECORDED: 'Prerecorded Course',
};

export interface LiveApplicationCourseRef {
  id: string;
  title: string;
  slug: string;
  courseType?: string;
}

export interface LiveApplicationStudentRef {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

export interface LiveApplicationReviewerRef {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

/** Shape returned by GET /admin/live-course-applications (list, populated refs). */
export interface LiveCourseApplication {
  id: string;
  applicationReference: string;
  applicationType?: ApplicationType;
  student?: LiveApplicationStudentRef | string | null;
  name: string;
  email: string;
  whatsappNumber: string;
  currentCompany: string;
  currentCity: string;
  courseInterested?: string;
  liveCourse: LiveApplicationCourseRef | string;
  referralSource: string;
  comment?: string;
  status: LiveApplicationStatus;
  adminRemarks?: string;
  reviewedBy?: LiveApplicationReviewerRef | string | null;
  reviewedAt?: string | null;
  convertedEnrollment?: string | null;
  followUpAt?: string | null;
  followUpNote?: string;
  followUpBy?: string | null;
  followUpNotifiedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type LiveApplicationsResponse = Paginated<LiveCourseApplication>;

/** Query params for GET /admin/live-course-applications (adminListQuery). */
export interface LiveApplicationListParams {
  page?: number;
  limit?: number;
  status?: LiveApplicationStatus;
  applicationType?: ApplicationType;
  liveCourse?: string;
  courseInterested?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  followUp?: 'due' | 'scheduled' | 'none';
  sort?: 'newest' | 'followup';
}

export interface UpdateLiveApplicationStatusInput {
  status: LiveApplicationStatus;
}

export interface UpdateLiveApplicationRemarksInput {
  adminRemarks: string;
}

export interface ConvertLiveApplicationResult {
  application: LiveCourseApplication;
  alreadyConverted: boolean;
}
