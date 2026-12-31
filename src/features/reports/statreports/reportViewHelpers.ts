// 실데이터 리포트 뷰가 함께 쓰는 계산 — 지점 열 추리기, 성별·언어권, 촬영 주체 표기.
import { statsChannelLabel, useStatsChannel } from '@/stores/statsChannelStore';
import type { GenderCounts, OutfitByKioskData, ShotGenderData } from './useStatReportLive';

/** 의상 × 키오스크 표를 한 지점 열로 줄인다 — 그 지점에서 촬영된 의상만, 많은 순. 지점이 표에 없으면 빈 표. */
export function onlyKiosk(data: OutfitByKioskData | undefined, kioskId: number): OutfitByKioskData | undefined {
  if (!data) return data;
  const i = data.kiosks.findIndex((k) => k.id === kioskId);
  if (i < 0) return { kiosks: [], outfits: [], colTotals: [] };
  const outfits = data.outfits
    .map((o) => ({ ...o, perKiosk: [o.perKiosk[i] ?? 0], total: o.perKiosk[i] ?? 0 }))
    .filter((o) => o.total > 0)
    .sort((a, b) => b.total - a.total);
  return { kiosks: [data.kiosks[i]], outfits, colTotals: [data.colTotals[i] ?? 0] };
}

/** 지점(표시명)의 성별 집계. 이름을 빼면 전체 합계. 집계가 아직 없으면 undefined(건수만 표시). */
export function genderOf(d: ShotGenderData | undefined, kioskName?: string): GenderCounts | undefined {
  if (!d) return undefined;
  if (!kioskName) return d;
  return d.kiosks.find((k) => k.kioskName === kioskName) ?? { male: 0, female: 0, unspecified: 0 };
}

/** 남·여 중 비율 "31.8% : 68.2%" — 남녀 모두 0 이면 — */
export function genderRatio(g?: GenderCounts): string {
  const mf = g ? g.male + g.female : 0;
  if (!g || mf === 0) return '—';
  const m = Math.round((g.male / mf) * 1000) / 10;
  return `${m}% : ${Math.round((100 - m) * 10) / 10}%`;
}

/** 언어권 집계 시작일 — 현장 키오스크가 언어를 보내기 시작한 뒤 첫 달부터 센다(사용자 결정 2026-11-02). 이보다 앞 촬영은 세지 않고,
 *  기간이 통째로 이보다 앞이면 섹션을 그리지 않는다. */
const LANGUAGE_SINCE = '2026-11-01';

/** 리포트 기간(yyyy-MM-dd, 끝 포함)을 언어권 집계 기간으로 자른다. */
export function languageRange(start: string, end: string): { start: string; on: boolean } {
  return { start: start < LANGUAGE_SINCE ? LANGUAGE_SINCE : start, on: end >= LANGUAGE_SINCE };
}

/** 리포트 머리글·PDF 파일명에 들어갈 촬영 주체 표기. 키오스크(기본)는 파일명에 붙이지 않는다. */
export function useChannelTag(): { text: string; file: string } {
  const channel = useStatsChannel();
  const text = statsChannelLabel(channel);
  return { text, file: channel === 'KIOSK' ? '' : `_${text.replace(/\s+/g, '')}` };
}
