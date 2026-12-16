/**
 * 롯데 키오스크 이벤트 — 관리자가 지점(키오스크)별로 등록하고, 키오스크 이벤트 화면이 진행 중·예정인 것만 보여 준다.
 *
 *   GET    /api/admin/lotte/events?kioskId&status&pageNum&pageSize → Page<LotteEventDto>
 *   POST   /api/admin/lotte/events        multipart: data(LotteEventRequest JSON) + image(선택) → LotteEventDto
 *   PUT    /api/admin/lotte/events/{id}   multipart: 위와 같음(사진을 안 보내면 유지, removeImage=true 면 지움)
 *   DELETE /api/admin/lotte/events/{id}   body { reason }
 *   (키오스크) GET /api/lotte/events?kioskId · /api/lotte/events/{id} — 다른 지점 행사(/api/events)와 같은 형식
 *
 * 담는 정보는 다른 지점 행사와 같다(카테고리·설명·사진·좌표·주최·대상·가격·무료 여부·문의·링크).
 * 날짜는 KST `yyyy-MM-dd`, 시각은 `yyyy-MM-ddTHH:mm:ss`.
 */

/** 롯데 이벤트 종류 — MAIN EVENT · POP-UP · ENTERTAINMENT · STORE EVENT */
export type LotteEventKind = 'MAIN_EVENT' | 'POP_UP' | 'ENTERTAINMENT' | 'STORE_EVENT';

/** 행사 카테고리 — 다른 지점 행사와 같은 값(키오스크 이벤트 화면의 공연·전시·기타 칩) */
export type LotteEventCategory = 'SHOW' | 'EXHIBITION' | 'FESTIVAL' | 'EDUEXP' | 'ETC';

/** 오늘 기준 — 서버가 startDate·endDate 로 계산해 거른다. */
export type LotteEventStatus = 'ONGOING' | 'UPCOMING' | 'ENDED';

export type LotteEventDto = {
  id: number;
  kioskId: number;
  kind: LotteEventKind;
  eventCategory: LotteEventCategory;
  title: string;
  startDate: string;
  endDate: string;
  /** 시간 안내(선택) — '18:00', '매일 11:00 · 15:00' */
  timeText: string | null;
  /** 장소(선택) — 비우면 키오스크에 지점 건물 이름이 나간다 */
  place: string | null;
  description: string | null;
  mainImage: string | null;
  /** 좌표(선택) — 비우면 키오스크 지도에 지점 위치가 나간다 */
  latitude: number | null;
  longitude: number | null;
  orgName: string | null;
  recruitTarget: string | null;
  price: string | null;
  isFree: boolean | null;
  inquiry: string | null;
  orgLink: string | null;
  createdAt: string;
  updatedAt: string;
  /** 마지막으로 고친 관리자 */
  updatedBy: string | null;
};

export type LotteEventRequest = {
  kioskId: number;
  kind: LotteEventKind;
  eventCategory: LotteEventCategory;
  title: string;
  startDate: string;
  endDate: string;
  timeText: string | null;
  place: string | null;
  description: string | null;
  latitude: number | null;
  longitude: number | null;
  orgName: string | null;
  recruitTarget: string | null;
  price: string | null;
  isFree: boolean | null;
  inquiry: string | null;
  orgLink: string | null;
  /** 수정 때 기존 사진 지우기(새 사진을 함께 보내면 무시) */
  removeImage: boolean;
};

export type LotteEventListParams = {
  kioskId?: number;
  status?: LotteEventStatus;
  pageNum: number;
  pageSize: number;
};
