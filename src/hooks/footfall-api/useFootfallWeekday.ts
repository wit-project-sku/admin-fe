import { useQuery } from '@tanstack/react-query';
import { APIService } from '../../utils/axios';
import { unwrapFootfall, type FootfallWeekdayRow } from './footfallTypes';

/** 요일별 유동인구 합계·일평균(월요일부터). kioskId 를 빼면 통계 대상 키오스크 전체. */
export const useFootfallWeekday = (start: string, end: string, enabled: boolean, kioskId?: number) =>
  useQuery({
    queryKey: ['footfallWeekday', start, end, kioskId ?? ''],
    enabled,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await APIService.private.get('/admin/stats/footfall/weekday', {
        params: { start, end, ...(kioskId ? { kioskId } : {}) },
      });
      const rows = unwrapFootfall<FootfallWeekdayRow[]>(res);
      return Array.isArray(rows) ? rows : [];
    },
  });
