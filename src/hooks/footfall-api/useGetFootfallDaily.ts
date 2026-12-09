import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { APIService } from '../../utils/axios';

export type UseGetFootfallDailyOptions = {
  enabled?: boolean;
  pageNum?: number;
  pageSize?: number;
};

/** 지점별 일별 유동인구. 촬영 주체(channel) 파라미터는 없다. */
export const useGetFootfallDaily = (
  start: string | null | undefined,
  end: string | null | undefined,
  options?: UseGetFootfallDailyOptions,
) => {
  const pageNum = options?.pageNum ?? 1;
  const pageSize = options?.pageSize ?? 10;
  const enabled = options?.enabled ?? true;

  const { data, isLoading, isPlaceholderData, error } = useQuery({
    queryKey: ['footfallDaily', start, end, pageNum, pageSize],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      return await APIService.private.get('/admin/stats/footfall/daily', {
        params: { start, end, pageNum, pageSize },
      });
    },
  });
  // isPlaceholderData: 기간을 바꾼 직후 이전 기간 응답이 잠시 남아 있는 상태(통계 리포트가 0 으로 깜빡이지 않게 거른다).
  return { data, isLoading, isPlaceholderData, error };
};
