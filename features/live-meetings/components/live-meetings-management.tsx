'use client';

import { useMemo, useRef, useState } from 'react';
import { CalendarClock, ExternalLink, Play, RefreshCw, Upload, Video, VideoOff } from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Select } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { useToast } from '@/providers/toast-provider';
import { formatDateTime } from '@/features/assignments/display';
import { useCoursesList } from '@/features/courses/hooks';
import type { LiveMeetingState, LiveSessionMeeting, RecordingStatus } from '@/types/live-meetings';
import {
  useCancelMeeting,
  useCourseLiveSessions,
  useCreateMeetingNow,
  useLessonAttendance,
  useLiveRecordings,
  useRecordingPlayback,
  useStartMeeting,
  useSyncAttendance,
  useTeamsStatus,
  useUploadRecording,
} from '../hooks';

const STATE_META: Record<LiveMeetingState, { label: string; tone: BadgeTone }> = {
  scheduled: { label: 'Scheduled', tone: 'neutral' },
  preparing: { label: 'Preparing meeting', tone: 'warning' },
  joinable: { label: 'Meeting ready', tone: 'info' },
  live: { label: 'Live now', tone: 'success' },
  ended: { label: 'Completed', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
  failed: { label: 'Failed', tone: 'danger' },
};

const RECORDING_META: Record<RecordingStatus, { label: string; tone: BadgeTone }> = {
  not_started: { label: 'No recording', tone: 'neutral' },
  processing: { label: 'Recording processing', tone: 'warning' },
  available: { label: 'Recording available', tone: 'success' },
  failed: { label: 'Recording failed', tone: 'danger' },
};

function formatDuration(seconds: number): string {
  if (!seconds) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m ? `${m}m ${s}s` : `${s}s`;
}

function AttendanceDialog({ lessonId, title, onClose }: { lessonId: string; title: string; onClose: () => void }) {
  const attendance = useLessonAttendance(lessonId, true);
  const sync = useSyncAttendance();
  const toast = useToast();
  const rows = attendance.data?.attendance ?? [];
  const absent = attendance.data?.absent ?? [];

  return (
      <Dialog open onClose={onClose} size="lg" title={`Attendance — ${title}`} description="Joined participants, emails, and enrolled students who did not join.">
      <div className="space-y-3">
        <div className="flex justify-end">
          <Button
            variant="secondary"
            onClick={() =>
              sync.mutate(lessonId, {
                onSuccess: (r) => toast.success('Attendance synced', `${r.upserted} participant records`),
                onError: (e) => toast.error('Sync failed', e instanceof Error ? e.message : undefined),
              })
            }
            disabled={sync.isPending}
          >
            <RefreshCw className={sync.isPending ? 'animate-spin' : ''} aria-hidden />
            Sync from Teams
          </Button>
        </div>
        {attendance.isPending ? (
          <Skeleton className="h-40" />
        ) : (
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-sm font-semibold text-ink">Joined ({rows.length})</p>
              {rows.length === 0 ? (
                <EmptyState title="No one joined yet" description="Joined names and emails appear after Teams attendance is synced." />
              ) : (
                <div className="overflow-x-auto rounded-xl border border-line">
                  <table className="w-full text-sm">
                    <thead className="bg-surface-2/60 text-left text-xs text-ink-muted">
                      <tr>
                        <th className="px-3 py-2 font-medium">Participant</th>
                        <th className="px-3 py-2 font-medium">Email</th>
                        <th className="px-3 py-2 font-medium">Joined</th>
                        <th className="px-3 py-2 font-medium">Left</th>
                        <th className="px-3 py-2 font-medium">Duration</th>
                        <th className="px-3 py-2 font-medium">Source</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.id} className="border-t border-line">
                          <td className="px-3 py-2">
                            <div className="font-medium text-ink">{r.participantName || 'Guest'}</div>
                            <div className="text-xs text-ink-subtle">{r.enrolled ? 'Enrolled student' : 'Guest / not matched'}</div>
                          </td>
                          <td className="px-3 py-2 text-ink-muted">{r.participantEmail || 'No email from Teams'}</td>
                          <td className="px-3 py-2 text-ink-muted">{formatDateTime(r.joinTime)}</td>
                          <td className="px-3 py-2 text-ink-muted">{formatDateTime(r.leaveTime)}</td>
                          <td className="px-3 py-2 text-ink-muted">{formatDuration(r.durationSeconds)}</td>
                          <td className="px-3 py-2"><Badge tone={r.source === 'report' ? 'info' : 'neutral'}>{r.source}</Badge></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold text-ink">Did not join ({absent.length})</p>
              {absent.length === 0 ? (
                <p className="text-sm text-ink-muted">Every enrolled student joined this class.</p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-line">
                  <table className="w-full text-sm">
                    <thead className="bg-surface-2/60 text-left text-xs text-ink-muted">
                      <tr>
                        <th className="px-3 py-2 font-medium">Student</th>
                        <th className="px-3 py-2 font-medium">Email</th>
                        <th className="px-3 py-2 font-medium">Enrollment</th>
                      </tr>
                    </thead>
                    <tbody>
                      {absent.map((student) => (
                        <tr key={student.studentId} className="border-t border-line">
                          <td className="px-3 py-2 font-medium text-ink">{student.name}</td>
                          <td className="px-3 py-2 text-ink-muted">{student.email || 'No email'}</td>
                          <td className="px-3 py-2 text-ink-muted">{student.enrollmentStatus}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}

export function LiveMeetingsManagement() {
  const toast = useToast();
  const [courseId, setCourseId] = useState('');
  const [attendanceFor, setAttendanceFor] = useState<{ id: string; title: string } | null>(null);

  const courses = useCoursesList({ page: 1, limit: 100, courseType: 'LIVE_SESSION' });
  const liveCourses = useMemo(() => courses.data?.data ?? [], [courses.data]);
  const teams = useTeamsStatus();
  const sessions = useCourseLiveSessions(courseId || null);
  const recordings = useLiveRecordings({ courseId: courseId || undefined }, Boolean(courseId));
  const start = useStartMeeting(courseId || null);
  const cancel = useCancelMeeting(courseId || null);
  const createNow = useCreateMeetingNow(courseId || null);
  const playback = useRecordingPlayback();
  const uploadRecording = useUploadRecording(courseId || null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const [uploadLessonId, setUploadLessonId] = useState<string | null>(null);

  const meetings = sessions.data ?? [];
  const recByLesson = useMemo(() => {
    const map = new Map<string, { id: string; status: string }>();
    for (const r of recordings.data ?? []) {
      if (!map.has(r.lessonId)) map.set(r.lessonId, { id: r.id, status: r.status });
    }
    return map;
  }, [recordings.data]);

  function handleStart(m: LiveSessionMeeting) {
    start.mutate(m.lessonId, {
      onSuccess: (r) => {
        if (r.startUrl) {
          window.open(r.startUrl, '_blank', 'noopener,noreferrer');
          toast.success('Meeting opened', 'Host controls launched in a new tab.');
        } else {
          toast.error('No start URL', 'Teams meeting is not ready yet.');
        }
      },
      onError: (e) => toast.error('Could not start meeting', e instanceof Error ? e.message : undefined),
    });
  }

  function handlePlayback(recordingId: string) {
    playback.mutate(recordingId, {
      onSuccess: (r) => window.open(r.playbackUrl, '_blank', 'noopener,noreferrer'),
      onError: (e) => toast.error('Playback unavailable', e instanceof Error ? e.message : undefined),
    });
  }

  return (
    <div>
      <PageHeader
        title="Live Sessions"
        description="Day-wise Microsoft Teams meetings, attendance and recordings for live courses."
        actions={
          teams.data ? (
            <Badge tone={teams.data.configured ? 'success' : 'warning'}>
              Teams {teams.data.configured ? 'connected' : 'not configured'}
            </Badge>
          ) : null
        }
      />

      <div className="mb-4 max-w-md">
        <Field id="lm-course" label="Live course">
          <Select id="lm-course" value={courseId} onChange={(e) => setCourseId(e.target.value)}>
            <option value="">Select a live course…</option>
            {liveCourses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </Select>
        </Field>
        {courses.isPending ? <Skeleton className="mt-2 h-10" /> : null}
        {!courses.isPending && liveCourses.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">No LIVE_SESSION courses yet. Create one from Course Management.</p>
        ) : null}
      </div>

      {courseId ? (
        sessions.isPending ? (
          <Skeleton className="h-64" />
        ) : sessions.isError ? (
          <ErrorState error={sessions.error} onRetry={() => sessions.refetch()} />
        ) : meetings.length === 0 ? (
          <EmptyState
            icon={<CalendarClock className="size-5" aria-hidden />}
            title="No live sessions"
            description="Add lessons of type 'live' to this course's curriculum and schedule their date and time. Teams meetings are created automatically 30 minutes before each published class."
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-sm">
              <thead className="bg-surface-2/60 text-left text-xs text-ink-muted">
                <tr>
                  <th className="px-3 py-2 font-medium">Day / Lesson</th>
                  <th className="px-3 py-2 font-medium">Scheduled</th>
                  <th className="px-3 py-2 font-medium">State</th>
                  <th className="px-3 py-2 font-medium">Recording</th>
                  <th className="px-3 py-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {meetings.map((m) => {
                  const state = STATE_META[m.state] ?? STATE_META.scheduled;
                  const recStatus = m.recordingStatus;
                  const rec = RECORDING_META[recStatus] ?? RECORDING_META.not_started;
                  const recItem = recByLesson.get(m.lessonId);
                  return (
                    <tr key={m.lessonId} className="border-t border-line align-top">
                      <td className="px-3 py-2">
                        <div className="font-medium text-ink">
                          {m.dayNumber ? `Day ${m.dayNumber} — ` : ''}
                          {m.title}
                        </div>
                        <div className="text-xs text-ink-subtle">{m.timezone}</div>
                        {m.meetingId ? <div className="mt-1 break-all font-mono text-[11px] text-ink-subtle">{m.meetingId}</div> : null}
                        {m.joinUrl ? (
                          <a href={m.joinUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline">
                            <ExternalLink className="size-3" aria-hidden /> Open Teams join link
                          </a>
                        ) : null}
                      </td>
                      <td className="px-3 py-2 text-ink-muted">
                        <div>{formatDateTime(m.startsAt)}</div>
                        {m.endsAt ? <div className="text-xs text-ink-subtle">→ {formatDateTime(m.endsAt)}</div> : null}
                      </td>
                      <td className="px-3 py-2">
                        <Badge tone={state.tone}>{state.label}</Badge>
                        {!m.hasMeeting && m.state !== 'cancelled' ? (
                          <div className="mt-1 text-xs text-ink-subtle">meeting not created yet</div>
                        ) : null}
                      </td>
                      <td className="px-3 py-2">
                        <Badge tone={rec.tone}>{rec.label}</Badge>
                        {recItem?.status === 'available' ? (
                          <button
                            type="button"
                            className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                            onClick={() => handlePlayback(recItem.id)}
                          >
                            <Play className="size-3" aria-hidden /> Watch
                          </button>
                        ) : null}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {m.hasMeeting && m.state !== 'cancelled' && m.state !== 'ended' ? (
                            <Button variant="primary" onClick={() => handleStart(m)} disabled={start.isPending} title="Open Teams meeting">
                              <Video className="size-4" aria-hidden /> Start
                            </Button>
                          ) : null}
                          {!m.hasMeeting && m.state !== 'cancelled' ? (
                            <Button
                              variant="secondary"
                              onClick={() =>
                                createNow.mutate(m.lessonId, {
                                  onSuccess: () => toast.success('Meeting created'),
                                  onError: (e) => toast.error('Create failed', e instanceof Error ? e.message : undefined),
                                })
                              }
                              disabled={createNow.isPending}
                            >
                              Create now
                            </Button>
                          ) : null}
                          {m.state !== 'cancelled' && m.state !== 'ended' ? (
                            <Button
                              variant="secondary"
                              onClick={() =>
                                cancel.mutate(m.lessonId, {
                                  onSuccess: () => toast.success('Meeting cancelled'),
                                  onError: (e) => toast.error('Cancel failed', e instanceof Error ? e.message : undefined),
                                })
                              }
                              disabled={cancel.isPending}
                            >
                              <VideoOff className="size-4" aria-hidden /> Cancel
                            </Button>
                          ) : null}
                          <Button variant="secondary" onClick={() => setAttendanceFor({ id: m.lessonId, title: m.title })}>
                            Attendance
                          </Button>
                          {m.state !== 'cancelled' ? (
                            <Button
                              variant="secondary"
                              disabled={uploadRecording.isPending}
                              onClick={() => {
                                setUploadLessonId(m.lessonId);
                                uploadInputRef.current?.click();
                              }}
                            >
                              <Upload className="size-4" aria-hidden />
                              {recItem?.status === 'available' ? 'Replace video' : 'Upload video'}
                            </Button>
                          ) : null}
                          {m.joinUrl ? (
                            <a href={m.joinUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
                              <ExternalLink className="size-3" aria-hidden /> Join link
                            </a>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : null}

      <input
        ref={uploadInputRef}
        type="file"
        accept="video/mp4,.mp4"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          const lessonId = uploadLessonId;
          event.target.value = '';
          if (!file || !lessonId) return;
          uploadRecording.mutate(
            { lessonId, file },
            {
              onSuccess: () => toast.success('Recording uploaded', 'Students can watch this video on the live lesson.'),
              onError: (e) => toast.error('Upload failed', e instanceof Error ? e.message : undefined),
            }
          );
        }}
      />

      {attendanceFor ? (
        <AttendanceDialog lessonId={attendanceFor.id} title={attendanceFor.title} onClose={() => setAttendanceFor(null)} />
      ) : null}
    </div>
  );
}
