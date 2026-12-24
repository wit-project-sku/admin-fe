/** 업무노트 서버(wit-worknote-be) 응답 타입. 서버 `src/worknote/schemas.ts` 와 같은 모양. */

export type ProjectStatus = 'IN_PROGRESS' | 'DONE' | 'ON_HOLD';
export type Priority = 'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW';
/** 승인 — 팀원·관리자가 만든 프로젝트는 최고관리자가 승인해야 쓸 수 있다. 최고관리자가 만든 것은 바로 APPROVED */
export type Approval = 'PENDING' | 'APPROVED' | 'REJECTED';

export type WnProject = {
  id: number;
  ownerId: number;
  /** 담당 이름. 계정 목록에 없으면 null */
  ownerName: string | null;
  /** 제목에 쓰는 담당 이름 'W)WIT=<이것>>제목' — 닉네임, 없으면 이름. 계정 목록에 없으면 null */
  titleName: string | null;
  /** 담당 소속 팀 코드(DEV·SO·PD). 안 정했으면 null */
  ownerTeam?: string | null;
  title: string;
  /** 공동 작업자(담당 빼고) — 보기만 한다. 기록·진행률·수정은 담당만 */
  members?: WnPerson[];
  /** 최고관리자가 담당을 정해 만든 프로젝트면 그 사람 이름 */
  assignedByName?: string | null;
  approval: Approval;
  /** 거절 사유(거절됐을 때만) */
  rejectReason: string | null;
  /** 내가 이름·기간·우선순위·기록 내용을 고칠 수 있는지 — 담당 또는 최고관리자 */
  canEdit: boolean;
  /** 내가 기간을 바꿀 수 있는지 — 승인 전에는 담당·최고관리자, 승인 뒤에는 최고관리자만 */
  canEditPeriod: boolean;
  /** 지연 업무일 — 진행 중인데 끝일이 지났으면 끝일 다음 날부터 오늘까지(보류·완료는 0) */
  delayDays: number;
  /** 완료한 날(완료 상태일 때만) */
  doneOn: string | null;
  /** 끝일과 견준 완료 — 양수 = 며칠 일찍, 음수 = 며칠 늦게, 0 = 끝일에 완료 — 화면엔 '완료'(업무일 기준) */
  doneDiffDays: number | null;
  startDate: string;
  endDate: string;
  status: ProjectStatus;
  priority: Priority;
  /** 일정(이미 정해진 일정) — 우선순위 대신 '일정'으로 표시하고 캘린더 맨 위에 놓는다. 옛 서버 응답엔 없다 */
  scheduleItem?: boolean;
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

/** 최고관리자가 승인된 프로젝트의 기간을 바꾼 이력 — 최근 것이 앞 */
export type WnPeriodChange = {
  changedOn: string;
  changedBy: string;
  fromStart: string;
  fromEnd: string;
  toStart: string;
  toEnd: string;
};

/** 사람 고르기용 — 제목엔 titleName(닉네임, 없으면 이름) */
export type WnPerson = { userId: number; name: string; titleName: string };

export type WnProjectDetail = { project: WnProject; entries: WnEntry[]; periodChanges: WnPeriodChange[] };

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
