import type { Priority, ProjectStatus, WnProject, WnEntry } from '../../hooks/worknote-api/worknoteTypes';

export const STATUS_LABEL: Record<ProjectStatus, string> = {
  IN_PROGRESS: '진행 중',
  ON_HOLD: '보류',
  DONE: '완료',
};
export const STATUSES: ProjectStatus[] = ['IN_PROGRESS', 'ON_HOLD', 'DONE'];

export const PRIORITY_LABEL: Record<Priority, string> = { URGENT: '긴급', HIGH: '우선', MEDIUM: '보통', LOW: '여유' };
export const PRIORITIES: Priority[] = ['URGENT', 'HIGH', 'MEDIUM', 'LOW'];
/** 우선순위 자리에 함께 놓는 '일정' — 고르면 우선순위 대신 이 이름으로 보인다 */
export const SCHEDULE_LABEL = '일정';
/** 정렬 — 일정 먼저, 그다음 긴급 · 우선 · 보통 · 여유 */
const PRIORITY_RANK: Record<Priority, number> = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
export const priorityRank = (p: { priority: Priority; scheduleItem?: boolean }) =>
  p.scheduleItem ? -1 : PRIORITY_RANK[p.priority];

export type Tone = 'ok' | 'soon' | 'over' | 'idle' | 'done';

/** 진행률 색 — 완료 초록, 보류 흐림, 끝일이 지났으면 빨강, 남은 업무일 2일 이하면 주황 */
export const toneOf = (p: WnProject, today: string): Tone => {
  if (p.status === 'DONE') return 'done';
  if (p.status === 'ON_HOLD') return 'idle';
  if (today > p.endDate) return 'over';
  return p.remainingBusinessDays <= 2 ? 'soon' : 'ok';
};

/** 시그니처 — W)WIT=이름>프로젝트 */
export const titleText = (name: string | null, title: string) => `W)WIT=${name ?? '알 수 없음'}>${title}`;

/** 프로젝트 제목에 쓰는 담당 이름 — 닉네임, 없으면 이름(옛 서버 응답엔 titleName 이 없다) */
export const ownerTitle = (p: {
  titleName?: string | null;
  ownerName: string | null;
  members?: { titleName: string }[];
}) => {
  const name = p.titleName ?? p.ownerName;
  return name == null ? null : name + withText(p.members);
};

/** 공동 작업자 — '(with JON)', 둘 이상이면 '(with JON 외 1명)'. 없으면 빈 글자 */
export const withText = (members?: { titleName: string }[]) => {
  if (!members?.length) return '';
  const [first, ...rest] = members;
  return `(with ${first.titleName}${rest.length ? ` 외 ${rest.length}명` : ''})`;
};

/** 날짜별로 묶는다 — 들어온 순서를 지킨다 */
export const groupByDate = (entries: WnEntry[]) => {
  const map = new Map<string, WnEntry[]>();
  entries.forEach((e) => map.set(e.workDate, [...(map.get(e.workDate) ?? []), e]));
  return [...map.entries()];
};
