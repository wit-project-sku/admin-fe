import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { APIService } from '../../utils/axios';

/** 팀원 정보(업무노트 마이페이지) — admin-be /api/users/me/profile · /api/users/{id}/profile */
export type StaffEducation = {
  degree: string | null;
  school: string | null;
  period: string | null;
  major: string | null;
  /** 학과(예: 전자공학과) — 전공과 따로 */
  department: string | null;
};
export type StaffCareer = { company: string | null; period: string | null; duty: string | null };

export type StaffProfile = {
  userId: number;
  username: string;
  name: string;
  /** 닉네임 — 업무노트 프로젝트 제목에 이름 대신. 없으면 null(이름이 나온다) */
  nickname: string | null;
  role: string;
  email: string | null;
  phoneNumber: string | null;
  employeeNo: string | null;
  position: string | null;
  /** 소속 팀 — 관리자·최고관리자가 정한다. 목록(DEV·SO·PD) 말고 직접 쓴 값도 온다. 안 정했으면 null */
  team: string | null;
  /** yyyy-MM-dd */
  joinedOn: string | null;
  /** yyyy-MM-dd */
  birthDate: string | null;
  personalEmail: string | null;
  researcherNo: string | null;
  highestDegree: string | null;
  skills: string | null;
  languages: string | null;
  educations: StaffEducation[];
  careers: StaffCareer[];
  /** 국가연구자번호 '발급 전'(새 계정 기본값) */
  researcherNoPending: boolean;
  /** 경력 '해당 없음' */
  careersNone: boolean;
  /** 어학 '해당 없음' */
  languagesNone: boolean;
  /** 다 적었는지 — 생년월일·역량·학력 + 경력·어학·연구자번호(또는 해당 없음·발급 전) */
  filled: boolean;
  /** 아직 안 적은 칸 이름 */
  missing: string[];
  /** 적어야 하는 날(계정 만든 날 + 7일) */
  profileDueOn: string;
  /** 남은 날수 — 음수면 지난 날수 */
  profileDaysLeft: number;
  /** 마지막으로 팀원 정보를 고친 사람(본인 또는 관리자) — 기록 전이면 null */
  lastEditedByName: string | null;
  /** 그 시각(KST, yyyy-MM-ddTHH:mm:ss) */
  lastEditedAt: string | null;
};

export type StaffProfileSummary = {
  userId: number;
  name: string;
  employeeNo: string | null;
  position: string | null;
  team: string | null;
  joinedOn: string | null;
  filled: boolean;
  missing: string[];
  profileDaysLeft: number;
  researcherNoPending: boolean;
};

/** 보낸 칸만 바뀐다 — 빈 문자열은 지움, 학력·경력은 통째로 */
export type MyProfileBody = Partial<
  Pick<
    StaffProfile,
    | 'nickname'
    | 'email'
    | 'phoneNumber'
    | 'birthDate'
    | 'personalEmail'
    | 'researcherNo'
    | 'highestDegree'
    | 'skills'
    | 'languages'
    | 'researcherNoPending'
    | 'careersNone'
    | 'languagesNone'
  >
> & { educations?: StaffEducation[]; careers?: StaffCareer[] };

export type StaffHrBody = { employeeNo: string; position: string; team: string | null; joinedOn: string | null };

/** 소속 팀 — 캘린더 우선순위 라벨에 '긴급=SO' 로 붙는다 */
export type Team = 'DEV' | 'SO' | 'PD';
export const TEAM_LABEL: Record<Team, string> = { DEV: '개발팀', SO: '운영팀', PD: '기획디자인팀' };
export const TEAMS: Team[] = ['DEV', 'SO', 'PD'];

type Envelope<T> = { data: T };
const KEY = ['staff-profile'] as const;
const unwrap = <T>(r: Envelope<T>) => r.data;

export const useMyProfile = () =>
  useQuery({
    queryKey: [...KEY, 'me'],
    queryFn: () => APIService.private.get<Envelope<StaffProfile>>('/users/me/profile').then(unwrap),
  });

export const useUpdateMyProfile = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: MyProfileBody) =>
      APIService.private.patch<Envelope<StaffProfile>>('/users/me/profile', body).then(unwrap),
    onSuccess: (p) => {
      qc.setQueryData([...KEY, 'me'], p);
      void qc.invalidateQueries({ queryKey: KEY });
    },
  });
};

export const useChangeMyPassword = () =>
  useMutation({
    mutationFn: (body: { currentPassword: string; newPassword: string }) =>
      APIService.private.patch('/users/me/password', body),
  });

export const useStaffProfileSummaries = (enabled: boolean) =>
  useQuery({
    queryKey: [...KEY, 'summaries'],
    queryFn: () => APIService.private.get<Envelope<StaffProfileSummary[]>>('/users/staff/profiles').then(unwrap),
    enabled,
  });

export const useStaffProfile = (userId: number | null) =>
  useQuery({
    queryKey: [...KEY, 'user', userId],
    queryFn: () => APIService.private.get<Envelope<StaffProfile>>(`/users/${userId}/profile`).then(unwrap),
    enabled: userId != null,
  });

/** 관리자가 팀원 정보(본인 입력 칸)를 고친다 — 몸통은 마이페이지와 같다 */
export const useUpdateStaffProfile = (userId: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: MyProfileBody) =>
      APIService.private.patch<Envelope<StaffProfile>>(`/users/${userId}/profile`, body).then(unwrap),
    onSuccess: (p) => {
      qc.setQueryData([...KEY, 'user', userId], p);
      void qc.invalidateQueries({ queryKey: KEY });
    },
  });
};

export const useUpdateStaffHr = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, body }: { userId: number; body: StaffHrBody }) =>
      APIService.private.put<Envelope<StaffProfile>>(`/users/${userId}/profile/hr`, body).then(unwrap),
    onSuccess: () => void qc.invalidateQueries({ queryKey: KEY }),
  });
};
