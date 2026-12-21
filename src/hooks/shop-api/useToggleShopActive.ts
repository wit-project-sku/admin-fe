import { useMutation, useQueryClient } from '@tanstack/react-query';
import { APIService } from '../../utils/axios';
import type { ShopActiveBody } from './shopApiTypes';
import type { GetAllShopsResponse } from './useGetAllShops';

export type ToggleShopActivePayload = {
  shopId: number | string;
  active: boolean;
};

type ShopsSnapshot = [readonly unknown[], GetAllShopsResponse | undefined][];

/** 목록 캐시에서 해당 상점의 active 만 바꾼다(다른 필드·순서는 그대로). */
function patchActive(data: GetAllShopsResponse | undefined, shopId: number | string, active: boolean) {
  if (!data?.data || !Array.isArray(data.data.content)) return data;
  return {
    ...data,
    data: {
      ...data.data,
      content: data.data.content.map((item) => {
        if (!item || typeof item !== 'object') return item;
        const o = item as Record<string, unknown>;
        return String(o.id ?? o.shopId) === String(shopId) ? { ...o, active } : item;
      }),
    },
  };
}

/**
 * PATCH `/admin/shops/{id}/active` — 키오스크·앱 노출 켜기/끄기(삭제 아님).
 * 표에서 바로 바뀌도록 목록 캐시(`shops-all`)를 먼저 고치고, 실패하면 이전 값으로 되돌린다.
 */
export const useToggleShopActive = () => {
  const queryClient = useQueryClient();
  const {
    mutate: toggleShopActive,
    mutateAsync: toggleShopActiveAsync,
    isPending,
    error,
  } = useMutation({
    mutationFn: async ({ shopId, active }: ToggleShopActivePayload) => {
      const body: ShopActiveBody = { active };
      return await APIService.private.patch(`/admin/shops/${shopId}/active`, body);
    },
    onMutate: async ({ shopId, active }) => {
      await queryClient.cancelQueries({ queryKey: ['shops-all'] });
      const snapshot: ShopsSnapshot = queryClient.getQueriesData<GetAllShopsResponse>({ queryKey: ['shops-all'] });
      queryClient.setQueriesData<GetAllShopsResponse>({ queryKey: ['shops-all'] }, (old) =>
        patchActive(old, shopId, active),
      );
      return { snapshot };
    },
    onError: (_err, _vars, context) => {
      context?.snapshot.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['shops-all'] });
    },
  });
  return { toggleShopActive, toggleShopActiveAsync, isPending, error };
};
