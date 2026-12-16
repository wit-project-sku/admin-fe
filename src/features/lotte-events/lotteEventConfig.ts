import shared from '@commons/shared.module.css';
import type {
  LotteEventCategory,
  LotteEventDto,
  LotteEventKind,
  LotteEventStatus,
} from '../../hooks/lotte-event-api/lotteEventTypes';
import { ymd } from '../lotte/lotteFormat';

export const LOTTE_EVENT_PAGE_SIZE = 20;
export const LOTTE_EVENT_TITLE_MAX = 40;
export const LOTTE_EVENT_REASON_MAX = 200;

export const LOTTE_EVENT_KINDS: { value: LotteEventKind; label: string }[] = [
  { value: 'MAIN_EVENT', label: 'MAIN EVENT' },
  { value: 'POP_UP', label: 'POP-UP' },
  { value: 'ENTERTAINMENT', label: 'ENTERTAINMENT' },
  { value: 'STORE_EVENT', label: 'STORE EVENT' },
];

/** 다른 지점 행사와 같은 카테고리. 키오스크 칩은 공연 · 전시 · 기타(축제·교육/체험은 기타로 묶인다). */
export const LOTTE_EVENT_CATEGORIES: { value: LotteEventCategory; label: string }[] = [
  { value: 'SHOW', label: '공연' },
  { value: 'EXHIBITION', label: '전시' },
  { value: 'FESTIVAL', label: '축제' },
  { value: 'EDUEXP', label: '교육/체험' },
  { value: 'ETC', label: '기타' },
];

export const LOTTE_EVENT_CATEGORY_LABEL: Record<LotteEventCategory, string> = Object.fromEntries(
  LOTTE_EVENT_CATEGORIES.map((c) => [c.value, c.label]),
) as Record<LotteEventCategory, string>;

export const LOTTE_EVENT_KIND_LABEL: Record<LotteEventKind, string> = Object.fromEntries(
  LOTTE_EVENT_KINDS.map((k) => [k.value, k.label]),
) as Record<LotteEventKind, string>;

export type LotteEventTab = LotteEventStatus | 'ALL';

export const LOTTE_EVENT_TABS: { key: LotteEventTab; label: string }[] = [
  { key: 'ONGOING', label: '진행 중' },
  { key: 'UPCOMING', label: '예정' },
  { key: 'ENDED', label: '종료' },
  { key: 'ALL', label: '전체' },
];

export const LOTTE_EVENT_STATUS_LABEL: Record<LotteEventStatus, string> = {
  ONGOING: '진행 중',
  UPCOMING: '예정',
  ENDED: '종료',
};

export const LOTTE_EVENT_STATUS_BADGE: Record<LotteEventStatus, string> = {
  ONGOING: `${shared.badge} ${shared.badgeGreen}`,
  UPCOMING: `${shared.badge} ${shared.badgeBlue}`,
  ENDED: `${shared.badge} ${shared.badgeGray}`,
};

/** 오늘(로컬 달력) 기준 상태 — 표시용. 거르기는 서버가 한다. */
export const eventStatusOf = (e: Pick<LotteEventDto, 'startDate' | 'endDate'>, today = ymd(new Date())): LotteEventStatus =>
  today < e.startDate ? 'UPCOMING' : today > e.endDate ? 'ENDED' : 'ONGOING';

/** `2026-11-13` → `11.13` */
const md = (d: string) => `${d.slice(5, 7)}.${d.slice(8, 10)}`;

/** 키오스크에 나가는 한 줄 — `11.13 ~ 11.30 18:00 · 롯데월드몰 1F 아트리움`. 장소가 비면 지점 건물 이름이 나간다. */
export const kioskWhenLine = (e: {
  startDate: string;
  endDate: string;
  timeText?: string | null;
  branchName: string;
  place?: string | null;
}): string => {
  const period = !e.startDate ? '' : e.startDate === e.endDate || !e.endDate ? md(e.startDate) : `${md(e.startDate)} ~ ${md(e.endDate)}`;
  const time = e.timeText?.trim() ? ` ${e.timeText.trim()}` : '';
  const where = e.place?.trim() || e.branchName;
  return [`${period}${time}`.trim(), where].filter(Boolean).join(' · ');
};

export const LOTTE_EVENT_MESSAGES = {
  loadError: '이벤트를 불러오지 못했습니다.',
  notReady: '이벤트 API 가 아직 서버에 없습니다(/api/admin/lotte/events). 서버에 반영되면 바로 동작합니다.',
  empty: '조건에 맞는 이벤트가 없습니다.',
  saveFailed: '이벤트를 저장하지 못했습니다.',
  imageTooLarge: '사진은 20MB 이하로 올려 주세요.',
  deleteFailed: '이벤트를 삭제하지 못했습니다.',
  branchMissing: (code: string) => `${code} 지점 키오스크가 서버에 아직 없습니다.`,
};
