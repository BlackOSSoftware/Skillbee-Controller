'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { servicesService } from '@/services/services.service';
import type {
  CategoryInput,
  ServiceInput,
  ServicesSettingsInput,
} from '@/services/services.service';
import type {
  ServiceListParams,
  ServiceSection,
  ServiceStatus,
} from '@/types/services';
import type { ServiceSeoListItem } from '@/types/services';

export function useServicesList(params: ServiceListParams) {
  return useQuery({
    queryKey: queryKeys.services.list(params as Record<string, unknown>),
    queryFn: () => servicesService.list(params),
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
  });
}

export function useServiceDetail(id: string | null) {
  return useQuery({
    queryKey: queryKeys.services.detail(id ?? ''),
    queryFn: () => servicesService.get(id as string),
    enabled: Boolean(id),
    staleTime: 0,
  });
}

function useInvalidateServices() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.services.all });
}

export function useCreateService() {
  const invalidate = useInvalidateServices();
  return useMutation({
    mutationFn: (input: ServiceInput) => servicesService.create(input),
    onSuccess: invalidate,
  });
}

export function useUpdateService(id: string) {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateServices();
  return useMutation({
    mutationFn: (input: ServiceInput) => servicesService.update(id, input),
    onSuccess: (data) => {
      invalidate();
      queryClient.setQueryData(queryKeys.services.detail(id), data);
    },
  });
}

export function useUpdateServiceSections(id: string) {
  const invalidate = useInvalidateServices();
  return useMutation({
    mutationFn: (sections: ServiceSection[]) => servicesService.updateSections(id, sections),
    onSuccess: invalidate,
  });
}

export function useSetServiceStatus() {
  const invalidate = useInvalidateServices();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ServiceStatus }) => servicesService.setStatus(id, status),
    onSuccess: invalidate,
  });
}

export function useDuplicateService() {
  const invalidate = useInvalidateServices();
  return useMutation({
    mutationFn: (id: string) => servicesService.duplicate(id),
    onSuccess: invalidate,
  });
}

export function useDeleteService() {
  const invalidate = useInvalidateServices();
  return useMutation({
    mutationFn: (id: string) => servicesService.remove(id),
    onSuccess: invalidate,
  });
}

export function useServiceCategories() {
  return useQuery({
    queryKey: queryKeys.services.categories(),
    queryFn: () => servicesService.listCategories(),
    staleTime: 60 * 1000,
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CategoryInput) => servicesService.createCategory(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.services.categories() }),
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: CategoryInput }) => servicesService.updateCategory(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.services.categories() }),
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => servicesService.deleteCategory(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.services.categories() }),
  });
}

export function useServicesSettings() {
  return useQuery({
    queryKey: queryKeys.services.settings(),
    queryFn: () => servicesService.getSettings(),
    staleTime: 60 * 1000,
  });
}

export function useUpdateServicesSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ServicesSettingsInput) => servicesService.updateSettings(input),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.services.settings(), data);
    },
  });
}

export function useServicesSeoList(params: { page?: number; limit?: number; search?: string }) {
  return useQuery({
    queryKey: queryKeys.services.seoList(params as Record<string, unknown>),
    queryFn: () => servicesService.listForSeo(params),
    placeholderData: keepPreviousData,
  });
}

export type { ServiceSeoListItem };
