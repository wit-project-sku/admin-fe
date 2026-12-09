import { useMemo, useState, useEffect, useCallback } from 'react';
import type { MonthlyShootingSort } from '../../hooks/dashboard-api/useGetMonthlyShootingStats';
import { useGetFootfallMonthly } from '../../hooks/footfall-api/useGetFootfallMonthly';
import { buildShootingStatsTableModel } from './shootingStatsMappers';
import { REPORT_MESSAGES } from './reportMessages';

const FOOTFALL_MONTHLY_PAGE_SIZE = 20;

/** 지점별 월별 유동인구 탭 — 사진 월별 훅과 같은 모양(촬영 주체 없음). */
export function useFootfallMonthlyReport(tabIsActive: boolean) {
  const [pageNum, setPageNum] = useState(1);
  const [monthSort, setMonthSortState] = useState<MonthlyShootingSort>('latest');

  const { data, error } = useGetFootfallMonthly({
    enabled: tabIsActive,
    pageNum,
    pageSize: FOOTFALL_MONTHLY_PAGE_SIZE,
    sort: monthSort,
  });

  const { rows, kioskNames, totalPages, totalElements } = useMemo(
    () => buildShootingStatsTableModel(data, 'month'),
    [data],
  );

  const setMonthSort = useCallback((next: MonthlyShootingSort) => {
    setMonthSortState(next);
    setPageNum(1);
  }, []);

  /** 로딩 중(data 없음)에는 페이지를 보정하지 않는다. */
  useEffect(() => {
    if (data == null) return;
    setPageNum((p) => Math.min(Math.max(1, p), Math.max(1, totalPages)));
  }, [totalPages, data]);

  const errorMessage = error ? REPORT_MESSAGES.monthlyLoadError : '';

  return {
    rows,
    kioskNames,
    errorMessage,
    pageNum,
    setPageNum,
    totalPages,
    totalElements,
    pageSize: FOOTFALL_MONTHLY_PAGE_SIZE,
    monthSort,
    setMonthSort,
  };
}
