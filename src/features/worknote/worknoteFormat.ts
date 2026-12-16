import type { ProjectStatus, WnEntry, WnProject } from '../../hooks/worknote-api/worknoteTypes';
import { daysBetween } from './worknoteDates';

export const STATUS_LABEL: Record<ProjectStatus, string> = {
  IN_PROGRESS: '진행 중',
  DONE: '완료',
  ON_HOLD: '보류',
};

type Tone = 'ok' | 'soon' | 'over' | 'idle' | 'done';

/** 기간 대비 지난 날의 비율. 완료는 100%, 끝이 2일 안이면 soon, 지났으면 over. */
export const progressOf = (p: WnProject, on: string): { pct: number; tone: Tone } => {
  const total = daysBetween(p.startDate, p.endDate) + 1;
  const passed = Math.min(Math.max(daysBetween(p.startDate, on) + 1, 0), total);
  const left = daysBetween(on, p.endDate);
  if (p.status === 'DONE') return { pct: 100, tone: 'done' };
  const pct = Math.round((passed / total) * 100);
  if (p.status === 'ON_HOLD') return { pct, tone: 'idle' };
  return { pct, tone: left < 0 ? 'over' : left <= 2 ? 'soon' : 'ok' };
};

export const durationDays = (p: Pick<WnProject, 'startDate' | 'endDate'>) => daysBetween(p.startDate, p.endDate) + 1;

/** 시그니처 — W)WIT=이름>프로젝트 */
export const titleText = (name: string | null, title: string) => `W)WIT=${name ?? '알 수 없음'}>${title}`;

/** 날짜별로 묶는다 — 들어온 순서(최신순)를 지킨다 */
export const groupByDate = (entries: WnEntry[]) => {
  const map = new Map<string, WnEntry[]>();
  entries.forEach((e) => map.set(e.workDate, [...(map.get(e.workDate) ?? []), e]));
  return [...map.entries()];
};
