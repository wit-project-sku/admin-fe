/**
 * 틀린그림찾기 지점 목록. 서버가 같은 지역의 키오스크를 한 벌로 묶으므로(인사동 1·2·3 → 1, 제주 8·9·11 → 8)
 * 키오스크 목록이 아니라 **묶음의 대표 id** 를 고르게 한다. 롯데는 지점마다 따로 저장된다.
 */
export const PUZZLE_REGIONS: { kioskId: number | null; label: string }[] = [
  { kioskId: null, label: '공통' },
  { kioskId: 1, label: '인사동' },
  { kioskId: 4, label: '오색시장' },
  { kioskId: 5, label: '화성휴게소' },
  { kioskId: 8, label: '제주' },
  { kioskId: 12, label: '롯데월드몰' },
  { kioskId: 13, label: '롯데 청량리점' },
  { kioskId: 14, label: '롯데시네마 홍대입구' },
  { kioskId: 15, label: '혜화역' },
];

export const regionLabel = (kioskId: number | null): string =>
  PUZZLE_REGIONS.find((r) => r.kioskId === kioskId)?.label ?? `키오스크 ${kioskId}`;
