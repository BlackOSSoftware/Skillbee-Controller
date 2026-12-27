import { apiClient } from '@/lib/api-client';
import { compactParams } from '@/lib/compact-params';
import type { ApiEnvelope } from '@/types/api';
import type {
  AttendanceReport,
  LiveMeetingState,
  LiveRecordingItem,
  LiveSessionDetail,
  LiveSessionMeeting,
  RecordingPlayback,
  StartMeetingResult,
  TeamsStatus,
} from '@/types/live-meetings';

export const liveMeetingsService = {
  /** GET /admin/courses/:courseId/live-sessions */
  async listForCourse(courseId: string): Promise<LiveSessionMeeting[]> {
    const res = await apiClient.get<ApiEnvelope<{ meetings: LiveSessionMeeting[] }>>(
      `/admin/courses/${courseId}/live-sessions`
    );
    return res.data.data.meetings;
  },

  /** GET /admin/lessons/:lessonId/live-session — includes host start URL. */
  async getAdminSession(lessonId: string): Promise<LiveSessionDetail> {
    const res = await apiClient.get<ApiEnvelope<LiveSessionDetail>>(
      `/admin/lessons/${lessonId}/live-session`
    );
    return res.data.data;
  },

  /** POST /admin/lessons/:lessonId/live-session/start — returns host start URL. */
  async start(lessonId: string): Promise<StartMeetingResult> {
    const res = await apiClient.post<ApiEnvelope<StartMeetingResult>>(
      `/admin/lessons/${lessonId}/live-session/start`
    );
    return res.data.data;
  },

  /** POST /admin/lessons/:lessonId/live-session/cancel */
  async cancel(lessonId: string) {
    const res = await apiClient.post<ApiEnvelope<{ lessonId: string; cancelled: boolean }>>(
      `/admin/lessons/${lessonId}/live-session/cancel`
    );
    return res.data.data;
  },

  /** POST /admin/lessons/:lessonId/live-session/create-now */
  async createNow(lessonId: string) {
    const res = await apiClient.post<ApiEnvelope<{ lessonId: string; meetingId?: string }>>(
      `/admin/lessons/${lessonId}/live-session/create-now`
    );
    return res.data.data;
  },

  /** GET /admin/lessons/:lessonId/attendance */
  async listAttendance(lessonId: string): Promise<AttendanceReport> {
    const res = await apiClient.get<ApiEnvelope<AttendanceReport>>(`/admin/lessons/${lessonId}/attendance`);
    return res.data.data;
  },

  /** POST /admin/lessons/:lessonId/attendance/sync */
  async syncAttendance(lessonId: string) {
    const res = await apiClient.post<ApiEnvelope<{ upserted: number }>>(
      `/admin/lessons/${lessonId}/attendance/sync`
    );
    return res.data.data;
  },

  /** POST /admin/lessons/:lessonId/recording/upload — manual MP4 for a live lesson. */
  async uploadRecording(lessonId: string, file: File): Promise<LiveRecordingItem> {
    const form = new FormData();
    form.append('file', file);
    const res = await apiClient.post<ApiEnvelope<{ recording: LiveRecordingItem }>>(
      `/admin/lessons/${lessonId}/recording/upload`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 0 }
    );
    return res.data.data.recording;
  },

  /** GET /admin/live-recordings?courseId=&lessonId= */
  async listRecordings(params: { courseId?: string; lessonId?: string } = {}): Promise<LiveRecordingItem[]> {
    const res = await apiClient.get<ApiEnvelope<{ recordings: LiveRecordingItem[] }>>(
      '/admin/live-recordings',
      { params: compactParams(params) }
    );
    return res.data.data.recordings;
  },

  /** GET /admin/live-recordings/:id/playback — fresh short-lived URL. */
  async recordingPlayback(recordingId: string): Promise<RecordingPlayback> {
    const res = await apiClient.get<ApiEnvelope<RecordingPlayback>>(
      `/admin/live-recordings/${recordingId}/playback`
    );
    return res.data.data;
  },

  /** GET /admin/teams/status */
  async teamsStatus(): Promise<TeamsStatus> {
    const res = await apiClient.get<ApiEnvelope<TeamsStatus>>('/admin/teams/status');
    return res.data.data;
  },
};

export type { LiveMeetingState };
