'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { companyStatisticsService } from '@/services/company-statistics.service';
import type { UpdateCompanyStatisticsInput } from '@/types/company-statistics';

export function useCompanyStatisticsAdmin() {
  return useQuery({
    queryKey: queryKeys.companyStatistics.admin(),
    queryFn: () => companyStatisticsService.getAdmin(),
    staleTime: 60 * 1000,
  });
}

export function useUpdateCompanyStatistics() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateCompanyStatisticsInput) => companyStatisticsService.updateAdmin(input),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.companyStatistics.admin(), data);
    },
  });
}
