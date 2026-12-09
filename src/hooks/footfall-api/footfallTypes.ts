/** 유동인구 월별 정렬 — UI 값. 서버 `sort`: latest → DESC, oldest → ASC. */
export type FootfallMonthlySort = 'latest' | 'oldest';

export type FootfallApiSort = 'ASC' | 'DESC';

export function footfallSortToApi(sort: FootfallMonthlySort): FootfallApiSort {
  return sort === 'latest' ? 'DESC' : 'ASC';
}

/** 월별·일별 응답 한 줄 — 사진 통계(`StatsDailyResponse`)와 같은 모양. */
export type FootfallStatsItem = {
  date: string;
  byKiosk: { kioskId: number; kioskName: string; count: number }[];
  dailyTotal: number;
};
