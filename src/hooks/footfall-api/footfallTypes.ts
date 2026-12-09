import type { MonthlyShootingSort } from '../dashboard-api/useGetMonthlyShootingStats';

export type FootfallApiSort = 'ASC' | 'DESC';

/** UI 정렬 → 서버 `sort`: latest → DESC, oldest → ASC. */
export function footfallSortToApi(sort: MonthlyShootingSort): FootfallApiSort {
  return sort === 'latest' ? 'DESC' : 'ASC';
}
