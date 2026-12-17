/** 업무노트 서버(wit-worknote-be) 응답 타입. 서버 `src/worknote/schemas.ts` 와 같은 모양. */

export type ProjectStatus = 'IN_PROGRESS' | 'DONE' | 'ON_HOLD';
export type Priority = 'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW';

export type WnProject = {
  id: number;
  ownerId: number;
  /** 담당 이름. 계정 목록에 없으면 null */
  ownerName: string | null;
  title: string;
  startDate: string;
  endDate: string;
  status: ProjectStatus;
  priority: Priority;
  /** 내가 담당인지 */
  mine: boolean;
  /** 담당 계정이 삭제됐는지 */
  ownerDeleted: boolean;
  /** 내가 지울 수 있는지 — 담당이거나, 담당이 삭제됐고 내가 관리자 */
  canDelete: boolean;
  /** 담당자가 직접 정한 진행률(0~100, 10 단위). 완료 상태면 100 */
  progress: number;
  /** 진행률을 마지막으로 바꾼 날. 한 번도 안 바꿨으면 null */
  progressUpdatedOn: string | null;
  /** 일정 경과(%) = 시작일부터 오늘까지 지난 업무일 ÷ 전체 업무일 */
  schedule: number;
  /** 기간의 업무일 수(주말·공휴일·회사 휴무 제외) */
  businessDays: number;
  /** 오늘 뒤로 남은 업무일 */
  remainingBusinessDays: number;
  /** 업무 기록 수 */
  entryCount: number;
  /** 마지막으로 기록한 날 */
  lastEntryOn: string | null;
};

/** 업무 기록 — 그날 한 일. 여러 줄로 적을 수 있다 */
export type WnEntry = {
  id: number;
  projectId: number;
  /** 한 날(업무일) */
  workDate: string;
  content: string;
  createdAt: string;
  updatedAt: string;
};

export type WnProjectDetail = { project: WnProject; entries: WnEntry[] };

export type WnHoliday = { date: string; name: string; company: boolean };

export type WnMemberRow = {
  userId: number;
  name: string;
  role: string;
  projects: WnProject[];
  /** 오늘 기록 수 */
  todayCount: number;
  lastEntry: { projectId: number; workDate: string; content: string } | null;
};

export type WnMembersPage = { members: WnMemberRow[] };

export type WnMemberDetail = WnMemberRow & {
  active: boolean;
  deleted: boolean;
  recentEntries: WnEntry[];
};

export type WnEnvelope<T> = { success: boolean; code: number; message: string; data: T };
