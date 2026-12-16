import { useQuery } from '@tanstack/react-query';
import { APIService } from '../../utils/axios';
import { useAuthStore } from '../../stores/authStore';

export const ROLE_ADMIN = 'ROLE_ADMIN';
export const ROLE_USER = 'ROLE_USER';
/** 일반 직원 — 관리자 웹 전체를 쓰되, 사용자 관리에서는 입점사(ROLE_USER) 계정만 다룬다(서버가 거른다). */
export const ROLE_EMPLOYEE = 'ROLE_EMPLOYEE';
/** 개발 시험 계정 — 관리자와 같은 권한. */
export const ROLE_DEVELOPER = 'ROLE_DEVELOPER';

export type UserRole = typeof ROLE_ADMIN | typeof ROLE_USER | typeof ROLE_EMPLOYEE | typeof ROLE_DEVELOPER;

/** 관리자 웹 전체 메뉴를 쓰는 역할(관리자·직원·개발자). 입점사(ROLE_USER)만 제한된다. */
export const isStaffRole = (role: string | null | undefined): boolean =>
  role === ROLE_ADMIN || role === ROLE_EMPLOYEE || role === ROLE_DEVELOPER;

/** 사용자 관리에서 모든 역할의 계정을 다룰 수 있는 역할(관리자·개발자). 직원은 입점사 계정만. */
export const canManageAllUsers = (role: string | null | undefined): boolean =>
  role === ROLE_ADMIN || role === ROLE_DEVELOPER;

export type MeUser = {
  userId: number;
  username: string;
  name: string;
  role: UserRole;
};

type ApiEnvelope<T> = {
  success?: boolean;
  code?: number;
  message?: string;
  data?: T;
};

const unwrapMePayload = (raw: unknown): MeUser | null => {
  if (!raw || typeof raw !== 'object') return null;
  const envelope = raw as ApiEnvelope<MeUser> & Partial<MeUser>;
  const candidate = envelope.data && typeof envelope.data === 'object' ? envelope.data : envelope;
  if (!candidate || typeof candidate !== 'object') return null;
  const { userId, username, name, role } = candidate as MeUser;
  if (typeof role !== 'string') return null;
  return {
    userId: Number(userId),
    username: String(username ?? ''),
    name: String(name ?? ''),
    role: role as UserRole,
  };
};

export const ME_QUERY_KEY = ['auth', 'me'] as const;

export const useGetMe = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);

  return useQuery({
    queryKey: ME_QUERY_KEY,
    queryFn: async () => APIService.private.get<unknown>('/users'),
    select: (raw): MeUser | null => unwrapMePayload(raw),
    enabled: hasHydrated && isAuthenticated,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
};
