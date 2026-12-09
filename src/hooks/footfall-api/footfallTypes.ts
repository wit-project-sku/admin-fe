import type { MonthlyShootingSort } from '../dashboard-api/useGetMonthlyShootingStats';

export type FootfallApiSort = 'ASC' | 'DESC';

/** UI 정렬 → 서버 `sort`: latest → DESC, oldest → ASC. */
export function footfallSortToApi(sort: MonthlyShootingSort): FootfallApiSort {
  return sort === 'latest' ? 'DESC' : 'ASC';
}

/** 일별·월별 응답 한 행의 지점 칸. kioskName 은 서버 원본(`#W001-인사동=북인사광장`). */
export type FootfallKioskCount = { kioskId: number; kioskName: string; count: number };

/** 일별(date=YYYY-MM-DD)·월별(date=YYYY-MM) 응답 한 행. */
export type FootfallDailyRow = { date: string; byKiosk: FootfallKioskCount[]; dailyTotal: number };

/** GET /admin/stats/footfall/hourly — 0~23시 분포 · 오전/오후 · 키오스크별 24칸. */
export type FootfallHourlyData = {
  hourly: { hour: number; count: number }[];
  amCount: number;
  pmCount: number;
  byKiosk: { kioskId: number; kioskName: string; hourly: number[] }[];
};

/** GET /admin/stats/footfall/weekday — 월요일부터 7행. */
export type FootfallWeekdayRow = { weekday: string; total: number; avg: number };

/** BaseResponse 언래핑 — APIService 가 벗기는 경우/안 벗기는 경우 모두 방어(통계 리포트 훅과 같은 규칙). */
export function unwrapFootfall<T>(res: unknown): T {
  const r = (res ?? {}) as Record<string, unknown>;
  return (r.data ?? r) as T;
}
