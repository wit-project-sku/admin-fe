import { APIService } from '../../utils/axios';
import { downloadXlsx } from '../../utils/xlsxExport';
import type { MonthlyShootingSort } from '../../hooks/dashboard-api/useGetMonthlyShootingStats';
import { footfallSortToApi } from '../../hooks/footfall-api/footfallTypes';
import { buildColumns } from './shootingReportExports';
import { buildShootingStatsTableModel } from './shootingStatsMappers';

/** 지점별 월별 유동인구 → .xlsx. 화면 현재 페이지가 아니라 전체(pageSize=전체건수로 재조회). */
export async function downloadFootfallMonthlyXlsx(sort: MonthlyShootingSort, totalElements: number): Promise<void> {
  const raw = await APIService.private.get('/admin/stats/footfall/monthly', {
    params: { pageNum: 1, pageSize: Math.max(1, totalElements), sort: footfallSortToApi(sort) },
  });
  const { rows, kioskNames } = buildShootingStatsTableModel(raw, 'month');
  if (rows.length === 0) return;
  downloadXlsx('유동인구_월별_상세.xlsx', '월별 유동인구', buildColumns('month', '월', kioskNames), rows);
}

/** 지점별 일별 유동인구 → .xlsx. 조회 기간 전체(pageSize=전체건수로 재조회). */
export async function downloadFootfallDailyXlsx(
  range: { start: string; end: string },
  totalElements: number,
): Promise<void> {
  if (!range.start || !range.end) return;
  const raw = await APIService.private.get('/admin/stats/footfall/daily', {
    params: { start: range.start, end: range.end, pageNum: 1, pageSize: Math.max(1, totalElements) },
  });
  const { rows, kioskNames } = buildShootingStatsTableModel(raw, 'date');
  if (rows.length === 0) return;
  downloadXlsx(
    `유동인구_일별_${range.start}_${range.end}.xlsx`,
    '일별 유동인구',
    buildColumns('date', '일자', kioskNames),
    rows,
  );
}
