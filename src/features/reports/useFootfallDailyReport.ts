import { useState, useCallback, useMemo, useEffect } from 'react';
import { useGetFootfallDaily } from '../../hooks/footfall-api/useGetFootfallDaily';
import { buildShootingStatsTableModel } from './shootingStatsMappers';
import { REPORT_MESSAGES } from './reportMessages';
import { getFirstOfMonthYmd, getLocalTodayYmd } from '../../utils/dateUtils';

const FOOTFALL_DAILY_PAGE_SIZE = 20;

/** 기본 기간 = 이번 달 1일 ~ 오늘(사진 일별 탭과 같다). */
function computeDefaultRange() {
  return { start: getFirstOfMonthYmd(), end: getLocalTodayYmd() };
}

/** 지점별 일별 유동인구 탭 — 사진 일별 훅과 같은 모양(촬영 주체 없음). */
export function useFootfallDailyReport(tabIsActive: boolean) {
  const defaultRange = useMemo(computeDefaultRange, []);
  const [dateDraft, setDateDraft] = useState(defaultRange);
  const [committedRange, setCommittedRange] = useState(defaultRange);
  const [pageNum, setPageNum] = useState(1);

  const runQuery = useCallback(() => {
    if (!dateDraft.start || !dateDraft.end) return;
    setPageNum(1);
    setCommittedRange({ start: dateDraft.start, end: dateDraft.end });
  }, [dateDraft.start, dateDraft.end]);

  const clearRange = useCallback(() => {
    setDateDraft({ start: '', end: '' });
    setCommittedRange({ start: '', end: '' });
    setPageNum(1);
  }, []);

  const rangeReady = Boolean(committedRange.start && committedRange.end);

  const { data, isLoading, error } = useGetFootfallDaily(committedRange.start, committedRange.end, {
    enabled: tabIsActive && rangeReady,
    pageNum,
    pageSize: FOOTFALL_DAILY_PAGE_SIZE,
  });

  const { rows, kioskNames, totalPages, totalElements } = useMemo(
    () => buildShootingStatsTableModel(data, 'date'),
    [data],
  );

  /** 로딩 중(data 없음)에는 페이지를 보정하지 않는다. */
  useEffect(() => {
    if (data == null) return;
    setPageNum((p) => Math.min(Math.max(1, p), Math.max(1, totalPages)));
  }, [totalPages, data]);

  const errorMessage = error ? REPORT_MESSAGES.dailyLoadError : '';

  return {
    dateDraft,
    setDateDraft,
    committedRange,
    runQuery,
    clearRange,
    isLoading,
    rows,
    kioskNames,
    errorMessage,
    pageNum,
    setPageNum,
    totalPages,
    totalElements,
    pageSize: FOOTFALL_DAILY_PAGE_SIZE,
  };
}
