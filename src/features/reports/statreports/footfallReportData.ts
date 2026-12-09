// 유동인구 리포트 뷰모델 — 일별·월별·시간대 API 를 합쳐 주간·월간 리포트가 함께 쓰는 숫자를 만든다.
//   일별(금기·전기) → 지점·날짜별 합, 월별(출시 후 전 달) → 총 누적, 시간대(키오스크별 24칸) → 오전/오후·피크·시간대별 상세.
// 지점을 고르면(kioskId) 모든 숫자가 그 지점만으로 계산된다. 키오스크 표시명은 kioskLabel(=뒤).
import { useEffect, useMemo } from 'react';
import { useGetFootfallDaily } from '@/hooks/footfall-api/useGetFootfallDaily';
import { useGetFootfallMonthly } from '@/hooks/footfall-api/useGetFootfallMonthly';
import { useFootfallHourly } from '@/hooks/footfall-api/useFootfallHourly';
import type { FootfallDailyRow } from '@/hooks/footfall-api/footfallTypes';
import { kioskLabel } from '@/utils/kioskHelpers';
import { getLocalTodayYmd } from '@/utils/dateUtils';

export type FootfallKioskOption = { id: number; name: string };

/** 출시 후 전 달을 한 번에 받는 월별 페이지 크기(10년치). 잘리면 총 누적이 과소로 나온다. */
const MONTHLY_ALL = 120;

function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** start~end(끝 포함) 날짜 목록 — 서버가 행을 주지 않은 날(출시 전)도 0 으로 채우기 위해 화면이 직접 만든다. */
function datesOf(start: string, end: string): string[] {
  const out: string[] = [];
  const d = new Date(`${start}T00:00:00`);
  const last = new Date(`${end}T00:00:00`);
  while (d <= last && out.length < 40) {
    out.push(ymd(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

/** 일별·월별 PageResponse → 행 목록. BaseResponse 를 벗긴 경우/안 벗긴 경우 모두 받는다. */
function readRows(raw: unknown): FootfallDailyRow[] {
  const root = ((raw as { data?: unknown } | undefined)?.data ?? raw) as unknown;
  const content = Array.isArray(root) ? root : (root as { content?: unknown } | undefined)?.content;
  if (!Array.isArray(content)) return [];
  return content.map((item) => {
    const o = (item ?? {}) as Record<string, unknown>;
    const byKiosk = Array.isArray(o.byKiosk) ? (o.byKiosk as Record<string, unknown>[]) : [];
    return {
      date: String(o.date ?? ''),
      dailyTotal: Number(o.dailyTotal ?? 0),
      byKiosk: byKiosk.map((k) => ({
        kioskId: Number(k.kioskId),
        kioskName: String(k.kioskName ?? ''),
        count: Number(k.count ?? 0),
      })),
    };
  });
}

/** 날짜 → (키오스크 id → 유동인구) */
function countsByDate(rows: FootfallDailyRow[]): Map<string, Map<number, number>> {
  const m = new Map<string, Map<number, number>>();
  for (const r of rows) m.set(r.date, new Map(r.byKiosk.map((k) => [k.kioskId, k.count])));
  return m;
}

/** 24칸 중 최댓값의 시. 전부 0 이면 -1. */
function peakOf(hourly: number[]): number {
  let best = -1;
  let max = 0;
  hourly.forEach((v, h) => {
    if (v > max) {
      max = v;
      best = h;
    }
  });
  return best;
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export type FootfallSite = {
  id: number;
  name: string;
  cur: number;
  prev: number;
  /** 0~23시 24칸 */
  hourly: number[];
  am: number;
  pm: number;
  peak: number;
};

export type FootfallDay = { date: string; perSite: number[]; total: number; prevTotal: number };

export type FootfallModel = {
  /** 고른 지점(없으면 전체 리포트) */
  sel?: FootfallKioskOption;
  /** 리포트에 나오는 지점 — 전체면 통계 대상 전 지점, 지점 리포트면 그 지점 하나 */
  sites: FootfallSite[];
  days: FootfallDay[];
  total: number;
  prevTotal: number;
  /** 토·일 합 */
  weekend: number;
  /** 서버가 행을 준 날 중 오늘까지의 날 수(출시 전·아직 안 온 날 제외, 최소 1) — 일평균 분모 */
  dataDays: number;
  /** 출시 후 전 달 합(총 누적) */
  cum: number;
  hourly: number[];
  am: number;
  pm: number;
  peak: number;
};

/** start~end 를 모두 담을 페이지 크기(일별 응답은 하루 1행). 여유 1행. */
function pageSizeFor(start: string, end: string): number {
  return datesOf(start, end).length + 1;
}

export function useFootfallReport({
  start,
  end,
  prevStart,
  prevEnd,
  kioskId,
  onKiosks,
}: {
  start: string;
  end: string;
  prevStart: string;
  prevEnd: string;
  kioskId?: number;
  onKiosks?: (list: FootfallKioskOption[]) => void;
}) {
  const cur = useGetFootfallDaily(start, end, { pageSize: pageSizeFor(start, end) });
  const prev = useGetFootfallDaily(prevStart, prevEnd, { pageSize: pageSizeFor(prevStart, prevEnd) });
  const monthly = useGetFootfallMonthly({ pageSize: MONTHLY_ALL });
  // 지점별 24칸이 같이 오므로 전체로 한 번만 받고, 지점 리포트는 그 지점 칸을 쓴다.
  const hourly = useFootfallHourly(start, end, true);

  const curRows = useMemo(() => readRows(cur.data), [cur.data]);
  const prevRows = useMemo(() => readRows(prev.data), [prev.data]);
  const monthRows = useMemo(() => readRows(monthly.data), [monthly.data]);

  // 지점 목록 = 통계 대상 키오스크(시간대 응답은 기간과 상관없이 전 지점을 준다). 등장 순서 유지.
  const kiosks = useMemo<FootfallKioskOption[]>(() => {
    const seen = new Map<number, string>();
    for (const k of hourly.data?.byKiosk ?? []) if (!seen.has(k.kioskId)) seen.set(k.kioskId, kioskLabel(k.kioskName));
    for (const r of curRows) for (const k of r.byKiosk) if (!seen.has(k.kioskId)) seen.set(k.kioskId, kioskLabel(k.kioskName));
    return [...seen.entries()].map(([id, name]) => ({ id, name }));
  }, [hourly.data, curRows]);

  useEffect(() => {
    if (onKiosks && kiosks.length > 0) onKiosks(kiosks);
  }, [onKiosks, kiosks]);

  const model = useMemo<FootfallModel>(() => {
    const sel = kioskId ? kiosks.find((k) => k.id === kioskId) : undefined;
    const shown = sel ? [sel] : kiosks;
    const curMap = countsByDate(curRows);
    const prevMap = countsByDate(prevRows);
    const dates = datesOf(start, end);
    const prevDates = datesOf(prevStart, prevEnd);
    const at = (m: Map<string, Map<number, number>>, date: string, id: number) => m.get(date)?.get(id) ?? 0;
    const today = getLocalTodayYmd();

    const hourlyById = new Map((hourly.data?.byKiosk ?? []).map((k) => [k.kioskId, k.hourly]));
    const sites: FootfallSite[] = shown.map((k) => {
      const h = Array.from({ length: 24 }, (_, i) => Number(hourlyById.get(k.id)?.[i] ?? 0));
      const am = sum(h.slice(0, 12));
      return {
        id: k.id,
        name: k.name,
        cur: sum(dates.map((d) => at(curMap, d, k.id))),
        prev: sum(prevDates.map((d) => at(prevMap, d, k.id))),
        hourly: h,
        am,
        pm: sum(h) - am,
        peak: peakOf(h),
      };
    });

    const days: FootfallDay[] = dates.map((date, i) => {
      const perSite = shown.map((k) => at(curMap, date, k.id));
      const pd = prevDates[i];
      return {
        date,
        perSite,
        total: sum(perSite),
        prevTotal: pd ? sum(shown.map((k) => at(prevMap, pd, k.id))) : 0,
      };
    });
    const weekend = sum(
      days.filter((d) => [0, 6].includes(new Date(`${d.date}T00:00:00`).getDay())).map((d) => d.total),
    );
    const ids = new Set(shown.map((k) => k.id));
    const cum = sum(monthRows.flatMap((r) => r.byKiosk.filter((k) => ids.has(k.kioskId)).map((k) => k.count)));
    const hourlyTotal = Array.from({ length: 24 }, (_, i) => sum(sites.map((s) => s.hourly[i])));
    const am = sum(hourlyTotal.slice(0, 12));

    return {
      sel,
      sites,
      days,
      total: sum(sites.map((s) => s.cur)),
      prevTotal: sum(sites.map((s) => s.prev)),
      weekend,
      dataDays: Math.max(1, curRows.filter((r) => r.date <= today).length),
      cum,
      hourly: hourlyTotal,
      am,
      pm: sum(hourlyTotal) - am,
      peak: peakOf(hourlyTotal),
    };
  }, [kioskId, kiosks, curRows, prevRows, monthRows, hourly.data, start, end, prevStart, prevEnd]);

  return {
    model,
    // 기간을 바꾼 직후 일별 훅은 이전 기간 응답을 잠시 보여 준다(keepPreviousData) — 새 응답이 올 때까지 불러오는 중으로 둔다.
    isLoading:
      cur.isLoading ||
      cur.isPlaceholderData ||
      prev.isLoading ||
      prev.isPlaceholderData ||
      monthly.isLoading ||
      hourly.isPending,
    isError: Boolean(cur.error || hourly.error),
  };
}
