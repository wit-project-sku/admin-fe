import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { APIService } from '@/utils/axios';
import { unwrapList } from '@/utils/unwrapApi';
import type { Puzzle, PuzzleStatus, PuzzleWriteBody } from './gameApiTypes';

const KEY = ['spot-difference-puzzles'];
const PATH = '/admin/games/spot-difference/puzzles';

export const useGetPuzzles = () => {
  const { data, isLoading, error } = useQuery({
    queryKey: KEY,
    queryFn: async () => APIService.private.get(PATH),
  });
  return { puzzles: unwrapList(data) as Puzzle[], isLoading, error };
};

type SaveArgs = { id?: number; body: PuzzleWriteBody; imageA?: File | null; imageB?: File | null };

/** 등록(id 없음) · 수정(id 있음). 수정에서 이미지는 두 장을 함께 넣었을 때만 바뀐다. */
export const useSavePuzzle = () => {
  const qc = useQueryClient();
  const { mutateAsync, isPending } = useMutation({
    mutationFn: async ({ id, body, imageA, imageB }: SaveArgs) => {
      const form = new FormData();
      form.append('data', new Blob([JSON.stringify(body)], { type: 'application/json' }));
      if (imageA) form.append('imageA', imageA);
      if (imageB) form.append('imageB', imageB);
      const config = { headers: { 'Content-Type': 'multipart/form-data' } };
      return id === undefined
        ? APIService.private.post(PATH, form, config)
        : APIService.private.put(`${PATH}/${id}`, form, config);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
  return { savePuzzleAsync: mutateAsync, isPending };
};

export const useChangePuzzleStatus = () => {
  const qc = useQueryClient();
  const { mutateAsync, isPending } = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: PuzzleStatus }) =>
      APIService.private.patch(`${PATH}/${id}/status`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
  return { changeStatusAsync: mutateAsync, isPending };
};

export const useDeletePuzzle = () => {
  const qc = useQueryClient();
  const { mutateAsync, isPending } = useMutation({
    mutationFn: async (id: number) => APIService.private.delete(`${PATH}/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
  return { deletePuzzleAsync: mutateAsync, isPending };
};
