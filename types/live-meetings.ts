/** Live meeting types — mirrors backend liveMeetings module responses. */

export type LiveMeetingState =
  | 'scheduled'
  | 'preparing'
  | 'joinable'
  | 'live'
  | 'ended'
  | 'cancelled'
  | 'failed';

export type MeetingStatus =
  | 'none'
  | 'scheduled'
  | 'creating'
  | 'ready'
  | 'live'
  | 'ended'
  | 'cancelled'
  | 'failed';

/** @deprecated Use MeetingStatus. Kept so existing admin screens keep compiling. */
export type ZoomMeetingStatus = MeetingStatus;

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
  meetingProvider?: string;
  meetingStatus?: MeetingStatus;
  meetingId?: string | null;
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
    meetingId?: string | null;
    meetingJoinUrl?: string | null;
    hostMeetingUrl?: string | null;
    meetingStatus?: MeetingStatus;
    zoomMeetingStatus?: ZoomMeetingStatus;
    recordingStatus?: RecordingStatus;
    recordingAvailableAt?: string | null;
  } | null;
  state: LiveMeetingState;
  teamsConfigured: boolean;
  zoomConfigured?: boolean;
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
  enrolled?: boolean;
  joinTime: string | null;
  leaveTime: string | null;
  durationSeconds: number;
  status: string;
  source: string;
}

export interface AbsentStudent {
  studentId: string;
  name: string;
  email: string;
  enrollmentStatus: string;
}

export interface AttendanceReport {
  attendance: AttendanceRecord[];
  absent: AbsentStudent[];
  summary: {
    joinedCount: number;
    enrolledJoinedCount: number;
    absentCount: number;
    guestCount: number;
    recordingStatus: RecordingStatus;
  };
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

export interface TeamsStatus {
  enabled: boolean;
  configured: boolean;
  provider: string;
  organizer: string;
  autoRecording: boolean;
  attendanceSync: boolean;
  recordingSync: boolean;
  webhookEnabled: boolean;
}

/** @deprecated Status endpoint now reports Microsoft Teams. */
export type ZoomStatus = TeamsStatus;
