'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { liveMeetingsService } from '@/services/live-meetings.service';

export function useCourseLiveSessions(courseId: string | null) {
  return useQuery({
    queryKey: queryKeys.liveMeetings.courseSessions(courseId ?? ''),
    queryFn: () => liveMeetingsService.listForCourse(courseId as string),
    enabled: Boolean(courseId),
    refetchInterval: 30_000,
  });
}

export function useAdminLiveSession(lessonId: string | null) {
  return useQuery({
    queryKey: queryKeys.liveMeetings.session(lessonId ?? ''),
    queryFn: () => liveMeetingsService.getAdminSession(lessonId as string),
    enabled: Boolean(lessonId),
  });
}

export function useLessonAttendance(lessonId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.liveMeetings.attendance(lessonId ?? ''),
    queryFn: () => liveMeetingsService.listAttendance(lessonId as string),
    enabled: Boolean(lessonId) && enabled,
  });
}

export function useLiveRecordings(params: { courseId?: string; lessonId?: string }, enabled = true) {
  return useQuery({
    queryKey: queryKeys.liveMeetings.recordings(params),
    queryFn: () => liveMeetingsService.listRecordings(params),
    enabled,
    refetchInterval: 60_000,
  });
}

export function useTeamsStatus(enabled = true) {
  return useQuery({
    queryKey: queryKeys.liveMeetings.teamsStatus(),
    queryFn: () => liveMeetingsService.teamsStatus(),
    enabled,
    staleTime: 5 * 60_000,
  });
}

function useInvalidateSessions(courseId?: string | null) {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: queryKeys.liveMeetings.all });
    if (courseId) qc.invalidateQueries({ queryKey: queryKeys.liveMeetings.courseSessions(courseId) });
  };
}

export function useStartMeeting(courseId?: string | null) {
  const invalidate = useInvalidateSessions(courseId);
  return useMutation({
    mutationFn: (lessonId: string) => liveMeetingsService.start(lessonId),
    onSuccess: invalidate,
  });
}

export function useCancelMeeting(courseId?: string | null) {
  const invalidate = useInvalidateSessions(courseId);
  return useMutation({
    mutationFn: (lessonId: string) => liveMeetingsService.cancel(lessonId),
    onSuccess: invalidate,
  });
}

export function useCreateMeetingNow(courseId?: string | null) {
  const invalidate = useInvalidateSessions(courseId);
  return useMutation({
    mutationFn: (lessonId: string) => liveMeetingsService.createNow(lessonId),
    onSuccess: invalidate,
  });
}

export function useSyncAttendance(courseId?: string | null) {
  const invalidate = useInvalidateSessions(courseId);
  return useMutation({
    mutationFn: (lessonId: string) => liveMeetingsService.syncAttendance(lessonId),
    onSuccess: invalidate,
  });
}

export function useRecordingPlayback() {
  return useMutation({
    mutationFn: (recordingId: string) => liveMeetingsService.recordingPlayback(recordingId),
  });
}

export function useUploadRecording(courseId?: string | null) {
  const invalidate = useInvalidateSessions(courseId);
  return useMutation({
    mutationFn: ({ lessonId, file }: { lessonId: string; file: File }) =>
      liveMeetingsService.uploadRecording(lessonId, file),
    onSuccess: invalidate,
  });
}
