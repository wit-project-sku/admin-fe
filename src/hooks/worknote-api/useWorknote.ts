import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { APIService } from '../../utils/axios';
import type {
  ProjectStatus,
  WnDayGroup,
  WnEnvelope,
  WnMemberDetail,
  WnMembersPage,
  WnMyProject,
  WnProject,
  WnProjectDetail,
  WnTimelineProject,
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
    queryFn: () => data(api.get<WnEnvelope<WnTimelineProject[]>>('/projects', { params: { ...p, q: qp(p.q) } })),
    placeholderData: keepPreviousData,
  });

export const useDayEntries = (date: string, q?: string) =>
  useQuery({
    queryKey: [...WN, 'entries', date, q ?? ''],
    queryFn: () => data(api.get<WnEnvelope<WnDayGroup[]>>('/entries', { params: { date, q: qp(q) } })),
    placeholderData: keepPreviousData,
  });

export const useMyProjects = (date: string, q?: string) =>
  useQuery({
    queryKey: [...WN, 'mine', date, q ?? ''],
    queryFn: () => data(api.get<WnEnvelope<WnMyProject[]>>('/projects/mine', { params: { date, q: qp(q) } })),
    placeholderData: keepPreviousData,
  });

export const useProjectDetail = (id: number | null, date?: string) =>
  useQuery({
    queryKey: [...WN, 'project', id, date ?? ''],
    queryFn: () => data(api.get<WnEnvelope<WnProjectDetail>>(`/projects/${id}`, { params: { date } })),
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

export type ProjectBody = { title: string; startDate: string; endDate: string };

export const useCreateProject = () =>
  useWnMutation((body: ProjectBody) => data(api.post<WnEnvelope<WnProject>>('/projects', body)));

export const useUpdateProject = () =>
  useWnMutation(({ id, body }: { id: number; body: ProjectBody & { status: ProjectStatus } }) =>
    data(api.put<WnEnvelope<WnProject>>(`/projects/${id}`, body)),
  );

export const useDeleteProject = () =>
  useWnMutation((id: number) => data(api.delete<WnEnvelope<{ deletedEntries: number }>>(`/projects/${id}`)));

export const useCreateEntry = () =>
  useWnMutation(({ projectId, workDate, content }: { projectId: number; workDate: string; content: string }) =>
    api.post(`/projects/${projectId}/entries`, { workDate, content }),
  );

export const useUpdateEntry = () =>
  useWnMutation(({ id, content }: { id: number; content: string }) => api.put(`/entries/${id}`, { content }));

export const useDeleteEntry = () => useWnMutation((id: number) => api.delete(`/entries/${id}`));
