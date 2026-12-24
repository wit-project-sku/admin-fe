/** 틀린그림찾기 API 타입 — 사진 합성을 기다리는 동안 키오스크에 나오는 게임. */

export type PuzzleStatus = 'ACTIVE' | 'HIDDEN';

/** 차이 한 곳. x·y 는 그림 크기 대비 0~1, radius 는 **가로 기준** 비율이다. */
export type PuzzleDiff = { x: number; y: number; radius: number };

export type Puzzle = {
  puzzleId: number;
  /** 관리용 이름. 키오스크에는 나오지 않는다. */
  name: string | null;
  /** 콘텐츠 그룹 키오스크 id. null 이면 전 지점 공통. */
  kioskId: number | null;
  status: PuzzleStatus;
  sortOrder: number;
  imageAUrl: string;
  imageBUrl: string;
  diffs: PuzzleDiff[];
};

/** 등록·수정 본문. 수정도 부분 수정이 아니라 통째로 바뀌므로 모든 값을 보낸다. */
export type PuzzleWriteBody = Pick<Puzzle, 'name' | 'kioskId' | 'status' | 'sortOrder' | 'diffs'>;
