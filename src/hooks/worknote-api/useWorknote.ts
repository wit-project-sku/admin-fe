import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { APIService } from '../../utils/axios';
import type {
  Priority,
  ProjectStatus,
  WnEnvelope,
  WnHoliday,
  WnMemberDetail,
  WnMembersPage,
  WnProject,
  WnProjectDetail,
  WnTodo,
  WnUrgent,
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

/** 남은 할 일이 있어 완료로 바로 못 바꿀 때(409) */
export const isRemainingConflict = (err: unknown) => isAxiosError(err) && err.response?.status === 409;

export const useTimeline = (p: { from: string; to: string; status?: ProjectStatus; q?: string }) =>
  useQuery({
    queryKey: [...WN, 'timeline', p],
    queryFn: () => data(api.get<WnEnvelope<WnProject[]>>('/projects', { params: { ...p, q: qp(p.q) } })),
    placeholderData: keepPreviousData,
  });

/** 캘린더 칸에 넣을 할 일 — 프로젝트 목록과 같은 거름(기간·상태·검색) */
export const useRangeTodos = (p: { from: string; to: string; status?: ProjectStatus; q?: string }) =>
  useQuery({
    queryKey: [...WN, 'todos', p],
    queryFn: () => data(api.get<WnEnvelope<WnTodo[]>>('/todos', { params: { ...p, q: qp(p.q) } })),
    placeholderData: keepPreviousData,
  });

export const useHolidays = (from: string, to: string) =>
  useQuery({
    queryKey: [...WN, 'holidays', from, to],
    queryFn: () => data(api.get<WnEnvelope<WnHoliday[]>>('/holidays', { params: { from, to } })),
    placeholderData: keepPreviousData,
    staleTime: 60 * 60 * 1000,
  });

export const useUrgent = () =>
  useQuery({
    queryKey: [...WN, 'urgent'],
    queryFn: () => data(api.get<WnEnvelope<WnUrgent>>('/todos/urgent')),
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

export type ProjectBody = { title: string; startDate: string; endDate: string; priority: Priority };

export const useCreateProject = () =>
  useWnMutation((body: ProjectBody) => data(api.post<WnEnvelope<WnProject>>('/projects', body)));

export const useUpdateProject = () =>
  useWnMutation(({ id, body }: { id: number; body: ProjectBody }) =>
    data(api.put<WnEnvelope<WnProject & { movedTodos: number }>>(`/projects/${id}`, body)),
  );

export const useSetStatus = () =>
  useWnMutation(({ id, status, remaining }: { id: number; status: ProjectStatus; remaining?: 'COMPLETE' | 'DELETE' }) =>
    data(api.post<WnEnvelope<WnProject & { gatheredTodos: number }>>(`/projects/${id}/status`, { status, remaining })),
  );

/** 진행률 직접 입력(0~100, 10 단위) — 할 일과 무관 */
export const useSetProgress = () =>
  useWnMutation(({ id, progress }: { id: number; progress: number }) =>
    data(api.post<WnEnvelope<WnProject>>(`/projects/${id}/progress`, { progress })),
  );

export const useDeleteProject = () =>
  useWnMutation((id: number) => data(api.delete<WnEnvelope<{ deletedTodos: number }>>(`/projects/${id}`)));

export const useCreateTodo = () =>
  useWnMutation(
    ({ projectId, date, content, weight }: { projectId: number; date: string; content: string; weight: number }) =>
      data(api.post<WnEnvelope<WnTodo>>(`/projects/${projectId}/todos`, { date, content, weight })),
  );

export const useUpdateTodo = () =>
  useWnMutation(({ id, content, weight }: { id: number; content: string; weight: number }) =>
    data(api.put<WnEnvelope<WnTodo>>(`/todos/${id}`, { content, weight })),
  );

export const useCheckTodo = () =>
  useWnMutation(({ id, done }: { id: number; done: boolean }) =>
    data(api.post<WnEnvelope<WnTodo>>(`/todos/${id}/check`, { done })),
  );

/** date = 'TODAY' 이면 오늘(주말이면 다음 업무일)로 */
export const useMoveTodo = () =>
  useWnMutation(({ id, date }: { id: number; date: string }) =>
    data(api.post<WnEnvelope<WnTodo>>(`/todos/${id}/move`, { date })),
  );

export const useDeleteTodo = () => useWnMutation((id: number) => api.delete(`/todos/${id}`));
