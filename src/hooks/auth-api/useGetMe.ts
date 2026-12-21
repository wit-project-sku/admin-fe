import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../stores/authStore';
import { parseJwtPayload } from '../../utils/authToken';

export const ROLE_ADMIN = 'ROLE_ADMIN';
/** 최고관리자(대표, 1명) — 관리자 권한 전부 + 승인된 업무노트 프로젝트의 기간 수정. 개발자가 서버에서 지정한다. */
export const ROLE_SUPER_ADMIN = 'ROLE_SUPER_ADMIN';
export const ROLE_USER = 'ROLE_USER';
/** 일반 직원 — 관리자 웹 전체를 쓰되, 사용자 관리에서는 입점사(ROLE_USER) 계정만 다룬다(서버가 거른다). */
export const ROLE_EMPLOYEE = 'ROLE_EMPLOYEE';
/** 개발 시험 계정 — 관리자와 같은 권한. */
export const ROLE_DEVELOPER = 'ROLE_DEVELOPER';

export type UserRole =
  | typeof ROLE_SUPER_ADMIN
  | typeof ROLE_ADMIN
  | typeof ROLE_USER
  | typeof ROLE_EMPLOYEE
  | typeof ROLE_DEVELOPER;

/** 관리자 웹 전체 메뉴를 쓰는 역할(관리자·직원·개발자). 입점사(ROLE_USER)만 제한된다. */
export const isStaffRole = (role: string | null | undefined): boolean =>
  role === ROLE_SUPER_ADMIN || role === ROLE_ADMIN || role === ROLE_EMPLOYEE || role === ROLE_DEVELOPER;

/** 사용자 관리에서 모든 역할의 계정을 다룰 수 있는 역할(관리자·개발자). 직원은 입점사 계정만. */
export const canManageAllUsers = (role: string | null | undefined): boolean =>
  role === ROLE_SUPER_ADMIN || role === ROLE_ADMIN || role === ROLE_DEVELOPER;

/** 업무노트 관리자(팀원 신상 미작성 알림 등) — 최고관리자·관리자. 개발자는 팀원 계정 탭만(canManageAllUsers) */
export const isWorknoteManager = (role: string | null | undefined): boolean =>
  role === ROLE_SUPER_ADMIN || role === ROLE_ADMIN;

/** 업무노트 프로젝트 승인·거절, 만들면 바로 승인 — 최고관리자만(관리자가 만든 것도 승인을 받는다) */
export const isWorknoteApprover = (role: string | null | undefined): boolean => role === ROLE_SUPER_ADMIN;

export type MeUser = {
  userId: number;
  username: string;
  name: string;
  role: UserRole;
};

export const ME_QUERY_KEY = ['auth', 'me'] as const;

/**
 * 로그인한 계정 — 액세스 토큰의 클레임(sub·role·userId·name)에서 읽는다.
 * 서버에 '내 정보' API 가 없다(GET /users 는 사용자 목록). 토큰이 바뀌면(로그인·갱신) 다시 계산된다.
 */
export const useGetMe = () => {
  const accessToken = useAuthStore((state) => state.accessToken);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);

  return useQuery({
    queryKey: [...ME_QUERY_KEY, accessToken],
    queryFn: async (): Promise<MeUser | null> => {
      const payload = parseJwtPayload(accessToken);
      const role = payload?.role ?? payload?.auth;
      if (!payload || typeof role !== 'string') return null;
      return {
        userId: Number(payload.userId),
        username: String(payload.sub ?? payload.username ?? ''),
        name: String(payload.name ?? ''),
        role: role as UserRole,
      };
    },
    enabled: hasHydrated && isAuthenticated && !!accessToken,
    staleTime: Infinity,
  });
};
