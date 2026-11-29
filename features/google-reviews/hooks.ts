'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { googleReviewsService } from '@/services/google-reviews.service';
import type { GoogleReviewListParams, UpdateGoogleSettingsInput } from '@/types/google-reviews';

export function useGoogleReviewsStatus() {
  return useQuery({
    queryKey: queryKeys.googleReviews.status(),
    queryFn: () => googleReviewsService.getStatus(),
    staleTime: 30 * 1000,
  });
}

export function useGoogleReviewsList(params: GoogleReviewListParams) {
  return useQuery({
    queryKey: queryKeys.googleReviews.list(params as Record<string, unknown>),
    queryFn: () => googleReviewsService.listReviews(params),
    staleTime: 30 * 1000,
  });
}

export function useUpdateGoogleSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateGoogleSettingsInput) => googleReviewsService.updateSettings(input),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.googleReviews.status(), data);
      queryClient.setQueryData(queryKeys.googleReviews.settings(), data);
    },
  });
}

export function useSyncGoogleReviews() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => googleReviewsService.syncNow(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.googleReviews.all });
    },
  });
}
