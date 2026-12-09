import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { APIService } from '../../utils/axios';
import type { MonthlyShootingSort } from '../dashboard-api/useGetMonthlyShootingStats';
import { footfallSortToApi } from './footfallTypes';

export type UseGetFootfallMonthlyOptions = {
  enabled?: boolean;
  pageNum?: number;
  pageSize?: number;
  sort?: MonthlyShootingSort;
};

/** 지점별 월별 유동인구. 촬영 주체(channel) 파라미터는 없다. */
export const useGetFootfallMonthly = (options?: UseGetFootfallMonthlyOptions) => {
  const pageNum = options?.pageNum ?? 1;
  const pageSize = options?.pageSize ?? 10;
  const sort = footfallSortToApi(options?.sort ?? 'latest');

  const { data, isLoading, error } = useQuery({
    queryKey: ['footfallMonthly', pageNum, pageSize, sort],
    enabled: options?.enabled ?? true,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      return await APIService.private.get('/admin/stats/footfall/monthly', {
        params: { pageNum, pageSize, sort },
      });
    },
  });
  return { data, isLoading, error };
};
