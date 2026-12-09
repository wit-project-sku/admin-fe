import { useQuery } from '@tanstack/react-query';
import { APIService } from '../../utils/axios';
import { unwrapFootfall, type FootfallHourlyData } from './footfallTypes';

/** 시간대별 유동인구 + 오전/오후 + 키오스크별 24칸. kioskId 를 빼면 통계 대상 키오스크 전체. */
export const useFootfallHourly = (start: string, end: string, enabled: boolean, kioskId?: number) =>
  useQuery({
    queryKey: ['footfallHourly', start, end, kioskId ?? ''],
    enabled,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await APIService.private.get('/admin/stats/footfall/hourly', {
        params: { start, end, ...(kioskId ? { kioskId } : {}) },
      });
      const data = unwrapFootfall<FootfallHourlyData>(res);
      return {
        hourly: data?.hourly ?? [],
        amCount: Number(data?.amCount ?? 0),
        pmCount: Number(data?.pmCount ?? 0),
        byKiosk: data?.byKiosk ?? [],
      };
    },
  });
