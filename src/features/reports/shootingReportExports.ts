import { APIService } from '../../utils/axios';
import { getStatsChannel, statsChannelLabel, type StatsChannel } from '@/stores/statsChannelStore';
import { downloadXlsx, type XlsxColumn } from '../../utils/xlsxExport';
import type { MonthlyShootingSort } from '../../hooks/dashboard-api/useGetMonthlyShootingStats';
import { AUTO_TOTAL_KEY, autoKey, buildShootingStatsTableModel } from './shootingStatsMappers';

type Row = Record<string, string | number>;

/** 키오스크(기존 기본값)가 아니면 파일 이름에 주체를 붙여 섞이지 않게 한다. */
function channelSuffix(channel: StatsChannel): string {
  return channel === 'KIOSK' ? '' : `_${statsChannelLabel(channel).replace(/\s+/g, '')}`;
}

/**
 * 시간열 + 지점(키오스크)별 열 + 합계 열 정의.
 * `rows` 를 주면 자동 촬영이 있는 지점만 '방문객'·'자동' 열을 맨 뒤에 덧붙인다(기존 열 순서는 그대로).
 */
export function buildColumns(
  timeKey: 'month' | 'date',
  timeHeader: string,
  kioskNames: string[],
  rows: Row[] = [],
): XlsxColumn<Row>[] {
  const split = (label: string, totalKey: string, auto: string): XlsxColumn<Row>[] =>
    rows.some((r) => Number(r[auto] ?? 0) > 0)
      ? [
          { header: `${label} 방문객`, value: (r) => Number(r[totalKey] ?? 0) - Number(r[auto] ?? 0), width: 14 },
          { header: `${label} 자동`, value: (r) => r[auto] ?? 0, width: 14 },
        ]
      : [];
  return [
    { header: timeHeader, value: (r) => String(r[timeKey] ?? ''), width: 12 },
    ...kioskNames.map<XlsxColumn<Row>>((k) => ({ header: k, value: (r) => r[k] ?? 0, width: 12 })),
    { header: '합계', value: (r) => r.total ?? 0, width: 10 },
    ...split('합계', 'total', AUTO_TOTAL_KEY),
    ...kioskNames.flatMap((k) => split(k, k, autoKey(k))),
  ];
}

/**
 * 지점별 월별 상세 → 진짜 .xlsx. 화면의 현재 페이지가 아니라 <b>조회된 전체 데이터</b>를 추출하며,
 * 정렬(최신순/등록순)은 화면과 동일하게 반영한다(추출 시점에 pageSize=전체건수로 재조회).
 */
export async function downloadMonthlyShootingXlsx(
  monthSort: MonthlyShootingSort,
  totalElements: number,
): Promise<void> {
  const sort = monthSort === 'latest' ? 'DESC' : 'ASC';
  const channel = getStatsChannel();
  const raw = await APIService.private.get('/admin/stats/monthly', {
    params: { pageNum: 1, pageSize: Math.max(1, totalElements), sort, channel },
  });
  const { rows, kioskNames } = buildShootingStatsTableModel(raw, 'month');
  if (rows.length === 0) return;
  downloadXlsx(`지점_월별_상세${channelSuffix(channel)}.xlsx`, '월별 상세', buildColumns('month', '월', kioskNames, rows), rows);
}

/**
 * 지점별 일별 상세 → 진짜 .xlsx. <b>조회 기간(start~end) 내 전체 데이터</b>만 추출한다
 * (추출 시점에 동일 기간 + pageSize=전체건수로 재조회).
 */
export async function downloadDailyShootingXlsx(
  range: { start: string; end: string },
  totalElements: number,
): Promise<void> {
  if (!range.start || !range.end) return;
  const channel = getStatsChannel();
  const raw = await APIService.private.get('/admin/stats/daily', {
    params: { start: range.start, end: range.end, pageNum: 1, pageSize: Math.max(1, totalElements), channel },
  });
  const { rows, kioskNames } = buildShootingStatsTableModel(raw, 'date');
  if (rows.length === 0) return;
  downloadXlsx(
    `지점_일별_상세${channelSuffix(channel)}_${range.start}_${range.end}.xlsx`,
    '일별 상세',
    buildColumns('date', '일자', kioskNames, rows),
    rows,
  );
}
