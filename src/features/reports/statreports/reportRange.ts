// 기간 지정 리포트의 기간 계산 — 비교 기간(바로 앞 같은 일수)과 그래프·표의 묶음 단위(일·주·월).
import { STATS_SINCE } from '@/utils/statsSince';

const YMD = /^\d{4}-\d{2}-\d{2}$/;

function toYmd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addDays(ymd: string, n: number): string {
  const d = new Date(`${ymd}T00:00:00`);
  d.setDate(d.getDate() + n);
  return toYmd(d);
}

/** start~end 일수(양 끝 포함). */
export function daySpan(start: string, end: string): number {
  return Math.round((Date.parse(`${end}T00:00:00`) - Date.parse(`${start}T00:00:00`)) / 86_400_000) + 1;
}

/** 어제까지 30일 — 기간 지정 리포트의 기본 기간. */
export function lastThirtyDays(): { start: string; end: string } {
  const end = addDays(toYmd(new Date()), -1);
  return { start: addDays(end, -29), end };
}

/** 고른 기간의 잘못된 점. 없으면 null. */
export function rangeError(start: string, end: string): string | null {
  if (!YMD.test(start) || !YMD.test(end)) return '시작일과 종료일을 모두 골라 주세요';
  if (start > end) return '종료일을 시작일 뒤로 골라 주세요';
  if (start < STATS_SINCE) return `통계는 ${STATS_SINCE}부터 있습니다`;
  if (end > toYmd(new Date())) return '종료일은 오늘까지 고를 수 있습니다';
  return null;
}

export type RangeInfo = {
  start: string;
  end: string;
  prevStart: string;
  prevEnd: string;
  days: number;
  /** 비교 기간 전체에 통계가 있는지. 일부만 있으면 증감이 부풀려지므로 비교하지 않는다. */
  hasPrev: boolean;
};

export function rangeOf(start: string, end: string): RangeInfo {
  const days = daySpan(start, end);
  const prevStart = addDays(start, -days);
  return { start, end, prevStart, prevEnd: addDays(start, -1), days, hasPrev: prevStart >= STATS_SINCE };
}

/** 리포트 머리글의 비교 기간 문구. */
export function prevPeriodText(r: RangeInfo): string {
  return r.hasPrev
    ? `비교 기간: ${r.prevStart} ~ ${r.prevEnd} (바로 앞 ${r.days}일)`
    : `비교 기간: 없음 (통계가 ${STATS_SINCE}부터 있어 바로 앞 ${r.days}일과 비교할 수 없습니다)`;
}

/** PDF 파일명에 붙는 기간 — 기간만 다른 파일끼리 이름이 겹치지 않게. */
export function rangeFileTag(r: RangeInfo): string {
  return `_${r.start.replace(/-/g, '')}-${r.end.replace(/-/g, '')}`;
}

type DailyRow = Record<string, string | number>;
export type RangeBucket = { label: string; rows: DailyRow[]; /** 월·주가 다 차지 않을 때의 실제 날짜 */ partial?: string };

function md(ymd: string): string {
  return `${Number(ymd.slice(5, 7))}/${Number(ymd.slice(8, 10))}`;
}

/** 31일 이하 일별 · 92일 이하 주별(시작일부터 7일씩) · 그보다 길면 월별. rows 는 날짜 오름차순. */
export function bucketRows(rows: DailyRow[], r: RangeInfo): { unit: '일별' | '주별' | '월별'; buckets: RangeBucket[] } {
  if (r.days <= 31) {
    return { unit: '일별', buckets: rows.map((row) => ({ label: md(String(row.date)), rows: [row] })) };
  }
  const unit = r.days <= 92 ? '주별' : '월별';
  const multiYear = r.start.slice(0, 4) !== r.end.slice(0, 4);
  const buckets: RangeBucket[] = [];
  for (let from = r.start; from <= r.end; ) {
    const y = Number(from.slice(0, 4));
    const m = Number(from.slice(5, 7));
    const fullEnd = unit === '주별' ? addDays(from, 6) : toYmd(new Date(y, m, 0));
    const to = fullEnd > r.end ? r.end : fullEnd;
    const isPartial = to !== fullEnd || (unit === '월별' && !from.endsWith('-01'));
    const name = unit === '주별' ? `${md(from)}~` : multiYear ? `${String(y).slice(2)}.${m}` : `${m}월`;
    const start = from;
    buckets.push({
      label: name,
      rows: rows.filter((row) => String(row.date) >= start && String(row.date) <= to),
      partial: isPartial ? `${md(from)}~${md(to)}` : undefined,
    });
    from = addDays(to, 1);
  }
  return { unit, buckets };
}
