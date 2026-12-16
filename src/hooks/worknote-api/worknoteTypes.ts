/** 업무노트 서버(wit-worknote-be) 응답 타입. 서버 `src/worknote/schemas.ts` 와 같은 모양. */

export type ProjectStatus = 'IN_PROGRESS' | 'DONE' | 'ON_HOLD';

export type WnProject = {
  id: number;
  ownerId: number;
  /** 담당 이름. 계정 목록에 없으면 null */
  ownerName: string | null;
  title: string;
  startDate: string;
  endDate: string;
  status: ProjectStatus;
  /** 내가 담당인지 */
  mine: boolean;
};

export type WnEntry = {
  id: number;
  projectId: number;
  workDate: string;
  content: string;
  createdAt: string;
  updatedAt: string;
};

export type WnTimelineProject = WnProject & { entryDates: string[] };
export type WnMyProject = WnProject & { entryCountOnDate: number };
export type WnDayGroup = { project: WnProject; entries: WnEntry[] };

export type WnProjectDetail = {
  project: WnProject;
  wroteDays7: number;
  entryCount: number;
  entries: WnEntry[];
};

export type WnWeekDay = { date: string; wrote: boolean; future: boolean };

export type WnMemberRow = {
  userId: number;
  name: string;
  role: string;
  projects: WnProject[];
  week: WnWeekDay[];
  wroteDays: number;
  lastEntry: { projectId: number; workDate: string; content: string } | null;
};

export type WnMembersPage = { weekStart: string; weekEnd: string; members: WnMemberRow[] };

export type WnMemberDetail = {
  userId: number;
  name: string;
  role: string;
  active: boolean;
  week: WnWeekDay[];
  entries7Count: number;
  projects: WnProject[];
  recentEntries: WnEntry[];
};

export type WnEnvelope<T> = { success: boolean; code: number; message: string; data: T };
