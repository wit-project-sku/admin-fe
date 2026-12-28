import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { APIService } from '../../utils/axios';
import type { ApiEnvelope, AppUserSummary, AppUserTrendPage, AppUserTrendRow } from './appUserStatsTypes';

/** 서버가 받는 페이지 크기 상한(하루 한 행으로 1년). 일별 기간도 이 일수를 넘길 수 없다. */
export const APP_USER_MAX_PAGE_SIZE = 366;

const BASE = '/admin/stats/app-users';

/** 가입자 수 요약 — 현재 회원, 누적 가입·탈퇴, 오늘·어제·이번 달·지난달 가입, 애플·구글별 회원. */
export const useAppUserSummary = () =>
  useQuery({
    queryKey: ['app-user-stats', 'summary'],
    queryFn: async () => (await APIService.private.get<ApiEnvelope<AppUserSummary>>(`${BASE}/summary`)).data,
  });

/** 일별 추이 — 서버는 최신 날짜부터 준다. 기간은 최대 366일이라 한 번에 받는다. */
export const useAppUserDaily = (start: string, end: string, enabled: boolean) =>
  useQuery({
    queryKey: ['app-user-stats', 'daily', start, end],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<AppUserTrendRow[]> => {
      const res = await APIService.private.get<ApiEnvelope<AppUserTrendPage>>(`${BASE}/daily`, {
        params: { start, end, pageNum: 1, pageSize: APP_USER_MAX_PAGE_SIZE },
      });
      return res.data?.content ?? [];
    },
  });

/** 월별 추이 — 첫 가입 달부터 이번 달까지(최신 달부터). 달 수가 적어 한 번에 받는다. */
export const useAppUserMonthly = (enabled: boolean) =>
  useQuery({
    queryKey: ['app-user-stats', 'monthly'],
    enabled,
    queryFn: async (): Promise<AppUserTrendRow[]> => {
      const res = await APIService.private.get<ApiEnvelope<AppUserTrendPage>>(`${BASE}/monthly`, {
        params: { pageNum: 1, pageSize: APP_USER_MAX_PAGE_SIZE, sort: 'DESC' },
      });
      return res.data?.content ?? [];
    },
  });
