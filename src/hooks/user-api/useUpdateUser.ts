import { useMutation, useQueryClient } from '@tanstack/react-query';
import { APIService } from '../../utils/axios';
import { USERS_BASE_KEY } from './useGetUsers';
import type { AdminUserRole } from './useGetUsers';

export type UpdateUserBody = {
  name?: string;
  email?: string;
  phoneNumber?: string;
  role?: AdminUserRole;
  password?: string;
  /** false 면 로그인할 수 없다(서버가 토큰도 끊는다) */
  isActive?: boolean;
};

export const useUpdateUser = () => {
  const queryClient = useQueryClient();

  const { mutateAsync: updateUserAsync, isPending } = useMutation({
    mutationFn: ({ userId, body }: { userId: number; body: UpdateUserBody }) =>
      APIService.private.patch(`/users/${userId}`, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: USERS_BASE_KEY });
    },
  });

  return { updateUserAsync, isPending };
};

/**
 * 회사 계정 아이디(사번) 바꾸기 — 최고관리자만(서버 USER4016). 바뀌면 그 사람의 옛 토큰이 모두 끊겨
 * 새 아이디(사번)로 다시 로그인해야 한다(자기 자신 포함).
 */
export const useChangeUsername = () => {
  const queryClient = useQueryClient();

  const { mutateAsync: changeUsernameAsync, isPending } = useMutation({
    mutationFn: ({ userId, username }: { userId: number; username: string }) =>
      APIService.private.patch(`/users/${userId}/username`, { username }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: USERS_BASE_KEY });
    },
  });

  return { changeUsernameAsync, isPending };
};
