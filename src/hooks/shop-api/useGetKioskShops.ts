import { useQuery } from '@tanstack/react-query';
import { APIService } from '../../utils/axios';
import type { GetAllShopsResponse } from './useGetAllShops';

/** 목록 조회 API 의 `order` — 등록일 기준 asc(오래된순)·desc(최신순). 비우면 키오스크 표시 순서. */
export type ShopOrder = 'asc' | 'desc';

const FETCH_PAGE_SIZE = 1000;

async function fetchAllShops(kioskId: number | string, order?: ShopOrder): Promise<GetAllShopsResponse> {
  const fetchPage = (pageNum: number) =>
    APIService.private.get<GetAllShopsResponse>('/admin/shops', {
      params: { kioskId, order, pageNum, pageSize: FETCH_PAGE_SIZE },
    });

  const first = await fetchPage(1);
  const totalPages = first.data?.totalPages ?? 1;
  if (totalPages <= 1) return first;

  const rest = await Promise.all(Array.from({ length: totalPages - 1 }, (_, i) => fetchPage(i + 2)));
  return {
    ...first,
    data: { ...first.data, content: [first, ...rest].flatMap((res) => res.data?.content ?? []) },
  };
}

/**
 * GET `/admin/shops` — 한 키오스크의 상점 전체.
 * API 에 카테고리·노출 여부 조건이 없어, 전부 받아 화면에서 거른다(한 페이지만 거르면 나머지 페이지의 상점이 빠진다).
 * 키가 `shops-all` 로 시작해야 노출 스위치(useToggleShopActive)의 캐시 갱신이 이 목록에도 적용된다.
 */
export const useGetKioskShops = (kioskId: number | string | null, order?: ShopOrder) => {
  const { data, isLoading, error, refetch } = useQuery<GetAllShopsResponse>({
    queryKey: ['shops-all', 'kiosk', kioskId, order ?? ''],
    enabled: kioskId != null && kioskId !== '',
    // 정렬만 바꿀 때는 이전 목록을 유지하고, 키오스크가 바뀌면 다른 지점 상점이 남지 않게 비운다.
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[2] === kioskId ? previous : undefined,
    queryFn: () => fetchAllShops(kioskId as number | string, order),
  });

  return { data, isLoading, error, refetch };
};
