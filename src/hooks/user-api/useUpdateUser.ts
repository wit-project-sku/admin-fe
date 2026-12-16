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
