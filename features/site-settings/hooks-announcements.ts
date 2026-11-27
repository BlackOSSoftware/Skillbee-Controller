'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { announcementsService } from '@/services/announcements.service';
import type { AnnouncementListParams, CreateAnnouncementInput, UpdateAnnouncementInput } from '@/types/announcements';

export function useAnnouncementsList(params: AnnouncementListParams) {
  return useQuery({
    queryKey: queryKeys.announcements.list(params),
    queryFn: () => announcementsService.list(params),
    placeholderData: keepPreviousData,
  });
}

function useInvalidateAnnouncements() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.announcements.lists() });
  };
}

export function useCreateAnnouncement() {
  const invalidate = useInvalidateAnnouncements();
  return useMutation({
    mutationFn: (input: CreateAnnouncementInput) => announcementsService.create(input),
    onSuccess: () => invalidate(),
  });
}

export function useUpdateAnnouncement() {
  const invalidate = useInvalidateAnnouncements();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateAnnouncementInput }) => announcementsService.update(id, input),
    onSuccess: () => invalidate(),
  });
}

export function useDeleteAnnouncement() {
  const invalidate = useInvalidateAnnouncements();
  return useMutation({
    mutationFn: (id: string) => announcementsService.remove(id),
    onSuccess: () => invalidate(),
  });
}
