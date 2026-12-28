import { APP_USER_MAX_PAGE_SIZE } from '../../hooks/app-user-stats-api/useAppUserStats';

const DAY_MS = 24 * 60 * 60 * 1000;

/** 오늘(KST)을 yyyy-MM-dd 로. 서버도 KST 로 센다. */
export function todayKst(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(now);
}

/** 서버 기본값과 같은 기간 — 이번 달 1일 ~ 오늘. */
export function defaultDailyRange(today: string = todayKst()) {
  return { start: `${today.slice(0, 8)}01`, end: today };
}

/** 기간이 잘못됐으면 안내 문구, 괜찮으면 null. */
export function validateDailyRange(start: string, end: string): string | null {
  if (!start || !end) return '시작일과 종료일을 모두 골라 주세요.';
  if (start > end) return '시작일이 종료일보다 늦습니다.';
  const days = (Date.parse(end) - Date.parse(start)) / DAY_MS + 1;
  if (days > APP_USER_MAX_PAGE_SIZE) return `기간은 최대 ${APP_USER_MAX_PAGE_SIZE}일까지 볼 수 있습니다.`;
  return null;
}

/** 그래프 축 라벨 — 일별 2026-12-05 → 12.05, 월별 2026-12 → 2026.12 */
export function trendLabel(date: string): string {
  return date.length > 7 ? date.slice(5).replace('-', '.') : date.replace('-', '.');
}

export const formatCount = (n: number) => n.toLocaleString('ko-KR');
