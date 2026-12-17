import { useMemo } from 'react';
import { useHolidays } from '../../hooks/worknote-api/useWorknote';
import type { HolidayMap } from './worknoteDates';

/** 기간의 공휴일·회사 휴무를 날짜 → 이름 표로 */
export const useHolidayMap = (from: string, to: string): HolidayMap => {
  const { data } = useHolidays(from, to);
  return useMemo(() => new Map((data ?? []).map((h) => [h.date, h.name])), [data]);
};
