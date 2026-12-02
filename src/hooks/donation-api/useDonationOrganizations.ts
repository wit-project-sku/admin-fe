import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { APIService } from '../../utils/axios';
import type { DonationTypeCode } from './donationApiTypes';
import type { LocalizedText, Translation } from '../../features/donations/donationTranslation';

/**
 * 기부 단체(NGO) — 목록 조회는 공용(`/api/donations/organizations`),
 * 등록/수정/삭제는 관리자 전용(`/api/admin/donations/organizations`).
 * 삭제는 소프트(active=false)이며, 행은 보존된다(캠페인 FK 보호).
 */
export type DonationOrganization = {
  id: number;
  type: DonationTypeCode;
  name: string;
  /** 8개 언어(번역이 없는 언어는 한국어). 옛 서버면 없음. */
  nameI18n?: LocalizedText | null;
  active: boolean;
  createdAt: string;
};

export type DonationOrganizationPage = {
  content: DonationOrganization[];
  totalElements: number;
  totalPages: number;
  pageNum: number;
  pageSize: number;
  last: boolean;
};

export type GetDonationOrganizationsResponse = {
  success: boolean;
  code: number;
  message: string;
  data: DonationOrganizationPage;
};

export type GetDonationOrganizationsParams = {
  pageNum?: number;
  pageSize?: number;
  /** 활성 여부 필터. 미전송 시 전체. */
  active?: boolean;
  /** 단체명 번역(한국어 외 7개 언어). 보내면 통째로 교체, 빼면 저장값 유지. */
  nameI18n?: Translation;
};

export type DonationOrganizationWriteBody = {
  type: DonationTypeCode;
  name: string;
  /** 활성 여부. 수정 시 토글로 변경 가능(생략 시 백엔드가 기존 값 유지). */
  active?: boolean;
};

export const DONATION_ORGANIZATIONS_QUERY_KEY = 'donation-organizations';

const ORGANIZATIONS_PUBLIC_PATH = '/donations/organizations';
const ORGANIZATIONS_ADMIN_PATH = '/admin/donations/organizations';

export const useGetDonationOrganizations = (params: GetDonationOrganizationsParams = {}) => {
  const pageNum = params.pageNum ?? 1;
  const pageSize = params.pageSize ?? 10;
  const active = params.active;

  return useQuery<GetDonationOrganizationsResponse>({
    queryKey: [DONATION_ORGANIZATIONS_QUERY_KEY, pageNum, pageSize, active ?? ''],
    queryFn: () =>
      APIService.private.get<GetDonationOrganizationsResponse>(ORGANIZATIONS_PUBLIC_PATH, {
        params: {
          pageNum,
          pageSize,
          ...(active != null ? { active } : {}),
        },
      }),
    placeholderData: keepPreviousData,
  });
};

export const useCreateDonationOrganization = () => {
  const queryClient = useQueryClient();
  const { mutate, mutateAsync, isPending, error } = useMutation({
    mutationFn: (body: DonationOrganizationWriteBody) =>
      APIService.private.post(ORGANIZATIONS_ADMIN_PATH, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [DONATION_ORGANIZATIONS_QUERY_KEY] });
    },
  });
  return { createOrganization: mutate, createOrganizationAsync: mutateAsync, isPending, error };
};

export const useUpdateDonationOrganization = () => {
  const queryClient = useQueryClient();
  const { mutate, mutateAsync, isPending, error } = useMutation({
    mutationFn: ({ id, body }: { id: number; body: DonationOrganizationWriteBody }) =>
      APIService.private.put(`${ORGANIZATIONS_ADMIN_PATH}/${id}`, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [DONATION_ORGANIZATIONS_QUERY_KEY] });
    },
  });
  return { updateOrganization: mutate, updateOrganizationAsync: mutateAsync, isPending, error };
};

export const useDeleteDonationOrganization = () => {
  const queryClient = useQueryClient();
  const { mutate, mutateAsync, isPending, error } = useMutation({
    mutationFn: (id: number) => APIService.private.delete(`${ORGANIZATIONS_ADMIN_PATH}/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [DONATION_ORGANIZATIONS_QUERY_KEY] });
    },
  });
  return { deleteOrganization: mutate, deleteOrganizationAsync: mutateAsync, isPending, error };
};

// 완전 삭제(물리) — 비활성 단체 정리용. 연결된 캠페인이 있으면 서버가 409(DONATION4013)로 거부.
export const usePermanentDeleteDonationOrganization = () => {
  const queryClient = useQueryClient();
  const { mutate, mutateAsync, isPending, error } = useMutation({
    mutationFn: (id: number) =>
      APIService.private.delete(`${ORGANIZATIONS_ADMIN_PATH}/${id}/permanent`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [DONATION_ORGANIZATIONS_QUERY_KEY] });
    },
  });
  return {
    deleteOrganizationPermanently: mutate,
    deleteOrganizationPermanentlyAsync: mutateAsync,
    isPending,
    error,
  };
};
