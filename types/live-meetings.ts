/** Live meeting types — mirrors backend liveMeetings module responses. */

export type LiveMeetingState =
  | 'scheduled'
  | 'preparing'
  | 'joinable'
  | 'live'
  | 'ended'
  | 'cancelled'
  | 'failed';

export type ZoomMeetingStatus =
  | 'none'
  | 'scheduled'
  | 'creating'
  | 'ready'
  | 'live'
  | 'ended'
  | 'cancelled'
  | 'failed';

export type RecordingStatus = 'not_started' | 'processing' | 'available' | 'failed';

export interface LiveSessionMeeting {
  lessonId: string;
  courseId: string;
  courseTitle?: string;
  title: string;
  dayNumber: number | null;
  startsAt: string | null;
  endsAt: string | null;
  timezone: string;
  durationMinutes: number | null;
  instructorId: string | null;
  zoomMeetingStatus: ZoomMeetingStatus;
  recordingStatus: RecordingStatus;
  recordingAvailableAt: string | null;
  hasMeeting: boolean;
  joinUrl: string | null;
  /** Host start URL — admin endpoints only, never render for students. */
  startUrl: string | null;
  state: LiveMeetingState;
}

export interface LiveSessionDetail {
  lessonId: string;
  courseId: string;
  courseTitle: string;
  title: string;
  liveSession: {
    meetingProvider?: string;
    meetingUrl?: string;
    startsAt?: string;
    endsAt?: string;
    timezone?: string;
    instructions?: string;
    dayNumber?: number | null;
    durationMinutes?: number | null;
    joinWindowMinutes?: number | null;
    instructorId?: string | null;
    zoomMeetingId?: string | null;
    zoomMeetingUuid?: string | null;
    zoomJoinUrl?: string | null;
    zoomStartUrl?: string | null;
    zoomPassword?: string | null;
    zoomMeetingStatus?: ZoomMeetingStatus;
    zoomCreatedAt?: string | null;
    recordingStatus?: RecordingStatus;
    recordingAvailableAt?: string | null;
  } | null;
  state: LiveMeetingState;
  zoomConfigured: boolean;
}

export interface StartMeetingResult {
  lessonId: string;
  startUrl: string | null;
  joinUrl: string | null;
  meetingId: string | null;
  state: LiveMeetingState;
}

export interface AttendanceRecord {
  id: string;
  studentId: string | null;
  participantName: string;
  participantEmail: string;
  joinTime: string | null;
  leaveTime: string | null;
  durationSeconds: number;
  status: string;
  source: string;
}

export interface LiveRecordingItem {
  id: string;
  lessonId: string;
  courseId: string;
  status: 'processing' | 'available' | 'failed';
  durationSeconds: number;
  totalSizeBytes: number;
  availableAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface RecordingPlayback {
  recordingId: string;
  lessonId: string;
  title: string;
  playbackUrl: string;
  expiresNote: string;
  durationSeconds: number;
  fileType: string;
}

export interface ZoomStatus {
  enabled: boolean;
  configured: boolean;
  hostEmail: string;
  apiBaseUrl: string;
}
