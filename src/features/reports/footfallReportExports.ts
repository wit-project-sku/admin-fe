import { APIService } from '../../utils/axios';
import { downloadXlsx, type XlsxColumn } from '../../utils/xlsxExport';
import { footfallSortToApi, type FootfallMonthlySort } from '../../hooks/footfall-api/footfallTypes';
import { buildShootingStatsTableModel } from './shootingStatsMappers';

type Row = Record<string, string | number>;

/** 시간열 + 지점(키오스크)별 열 + 합계 열 정의. */
function buildColumns(timeKey: 'month' | 'date', timeHeader: string, kioskNames: string[]): XlsxColumn<Row>[] {
  return [
    { header: timeHeader, value: (r) => String(r[timeKey] ?? ''), width: 12 },
    ...kioskNames.map<XlsxColumn<Row>>((k) => ({ header: k, value: (r) => r[k] ?? 0, width: 12 })),
    { header: '합계', value: (r) => r.total ?? 0, width: 10 },
  ];
}

/** 지점별 월별 유동인구 → .xlsx. 화면 현재 페이지가 아니라 전체(pageSize=전체건수로 재조회). */
export async function downloadFootfallMonthlyXlsx(sort: FootfallMonthlySort, totalElements: number): Promise<void> {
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
