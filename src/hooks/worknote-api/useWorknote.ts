import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { APIService } from '../../utils/axios';
import type {
  WnPerson,
  Priority,
  ProjectStatus,
  WnEnvelope,
  WnHoliday,
  WnMemberDetail,
  WnMembersPage,
  WnProject,
  WnProjectDetail,
  WnEntry,
} from './worknoteTypes';

const WN = ['worknote'] as const;
const api = APIService.worknote;
const data = <T>(p: Promise<WnEnvelope<T>>) => p.then((r) => r.data);
const qp = (q?: string) => (q && q.trim() ? q.trim() : undefined);

/** 서버가 준 안내 문구를 그대로 보여 준다. 응답이 없으면 연결 문제로 본다. */
export const worknoteErrorMessage = (err: unknown): string => {
  if (isAxiosError(err)) {
    if (!err.response) return '서버에 연결하지 못했습니다. 네트워크와 접속 주소를 확인해 주세요.';
    const msg = (err.response.data as { message?: string } | undefined)?.message;
    if (msg) return msg;
    return `요청을 처리하지 못했습니다. (${err.response.status})`;
  }
  return err instanceof Error ? err.message : '요청을 처리하지 못했습니다.';
};

export const useTimeline = (p: { from: string; to: string; status?: ProjectStatus; q?: string }) =>
  useQuery({
    queryKey: [...WN, 'timeline', p],
    queryFn: () => data(api.get<WnEnvelope<WnProject[]>>('/projects', { params: { ...p, q: qp(p.q) } })),
    placeholderData: keepPreviousData,
  });

/** 기간의 업무 기록 — 프로젝트 목록과 같은 거름(기간·상태·검색) */
export const useRangeEntries = (p: { from: string; to: string; status?: ProjectStatus; q?: string }) =>
  useQuery({
    queryKey: [...WN, 'entries', p],
    queryFn: () => data(api.get<WnEnvelope<WnEntry[]>>('/entries', { params: { ...p, q: qp(p.q) } })),
    placeholderData: keepPreviousData,
  });

export const useHolidays = (from: string, to: string) =>
  useQuery({
    queryKey: [...WN, 'holidays', from, to],
    queryFn: () => data(api.get<WnEnvelope<WnHoliday[]>>('/holidays', { params: { from, to } })),
    placeholderData: keepPreviousData,
    staleTime: 60 * 60 * 1000,
  });

export const useMyProjects = (q?: string) =>
  useQuery({
    queryKey: [...WN, 'mine', q ?? ''],
    queryFn: () => data(api.get<WnEnvelope<WnProject[]>>('/projects/mine', { params: { q: qp(q) } })),
    placeholderData: keepPreviousData,
  });

export const useProjectDetail = (id: number | null) =>
  useQuery({
    queryKey: [...WN, 'project', id],
    queryFn: () => data(api.get<WnEnvelope<WnProjectDetail>>(`/projects/${id}`)),
    enabled: id != null,
  });

/** 승인 대기 프로젝트 — 관리자에게만 */
export const usePendingProjects = (enabled: boolean) =>
  useQuery({
    queryKey: [...WN, 'pending'],
    queryFn: () => data(api.get<WnEnvelope<WnProject[]>>('/projects/pending')),
    enabled,
  });

/** 공동 작업자·담당 고르기용 — 사용 중인 계정 전체(팀원도 부른다) */
export const usePeople = () =>
  useQuery({
    queryKey: [...WN, 'people'],
    queryFn: () => data(api.get<WnEnvelope<WnPerson[]>>('/people')),
    staleTime: 60_000,
  });

export const useMembers = () =>
  useQuery({
    queryKey: [...WN, 'members'],
    queryFn: () => data(api.get<WnEnvelope<WnMembersPage>>('/members')),
  });

export const useMemberDetail = (userId: number | null) =>
  useQuery({
    queryKey: [...WN, 'member', userId],
    queryFn: () => data(api.get<WnEnvelope<WnMemberDetail>>(`/members/${userId}`)),
    enabled: userId != null,
  });

/** 쓰기가 끝나면 업무노트 화면 전체를 다시 받는다 — 탭이 서로 같은 데이터를 다른 모양으로 보여 준다. */
const useWnMutation = <V, R>(fn: (v: V) => Promise<R>) => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: WN }) });
};

export type ProjectBody = {
  title: string;
  startDate: string;
  endDate: string;
  priority: Priority;
  /** 일정 — 최고관리자만 보낸다(다른 사람이 바꾸려 하면 서버가 403). 일정이면 서버가 우선순위를 보통으로 둔다 */
  scheduleItem?: boolean;
  /** 담당 — 최고관리자만 남을 정한다. 없으면 나 */
  ownerId?: number;
  /** 공동 작업자(담당 빼고) */
  memberIds?: number[];
};

export const useCreateProject = () =>
  useWnMutation((body: ProjectBody) => data(api.post<WnEnvelope<WnProject>>('/projects', body)));

export const useUpdateProject = () =>
  useWnMutation(({ id, body }: { id: number; body: ProjectBody }) =>
    data(api.put<WnEnvelope<WnProject>>(`/projects/${id}`, body)),
  );

export const useSetStatus = () =>
  useWnMutation(({ id, status }: { id: number; status: ProjectStatus }) =>
    data(api.post<WnEnvelope<WnProject>>(`/projects/${id}/status`, { status })),
  );

/** 진행률 직접 입력(0~100, 10 단위) — 기록과 무관 */
export const useSetProgress = () =>
  useWnMutation(({ id, progress }: { id: number; progress: number }) =>
    data(api.post<WnEnvelope<WnProject>>(`/projects/${id}/progress`, { progress })),
  );

export const useApproveProject = () =>
  useWnMutation((id: number) => data(api.post<WnEnvelope<WnProject>>(`/projects/${id}/approve`, {})));

export const useRejectProject = () =>
  useWnMutation(({ id, reason }: { id: number; reason: string }) =>
    data(api.post<WnEnvelope<WnProject>>(`/projects/${id}/reject`, { reason })),
  );

export const useDeleteProject = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => data(api.delete<WnEnvelope<{ deletedEntries: number }>>(`/projects/${id}`)),
    // 지운 프로젝트의 상세는 다시 받지 않는다(404)
    onSuccess: (_r, id) => {
      qc.removeQueries({ queryKey: [...WN, 'project', id] });
      return qc.invalidateQueries({ queryKey: WN });
    },
  });
};

export const useCreateEntry = () =>
  useWnMutation(({ projectId, workDate, content }: { projectId: number; workDate: string; content: string }) =>
    data(api.post<WnEnvelope<WnEntry>>(`/projects/${projectId}/entries`, { workDate, content })),
  );

export const useUpdateEntry = () =>
  useWnMutation(({ id, content }: { id: number; content: string }) =>
    data(api.put<WnEnvelope<WnEntry>>(`/entries/${id}`, { content })),
  );

export const useDeleteEntry = () => useWnMutation((id: number) => data(api.delete<WnEnvelope<null>>(`/entries/${id}`)));
