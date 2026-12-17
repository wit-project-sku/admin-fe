function firstStr(...vals: unknown[]): string {
  for (const v of vals) {
    if (typeof v === 'string' && v.trim()) return v.trim();
    if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  }
  return '';
}

export type ShopRow = {
  id: number | string;
  kioskId?: number | string;
  name: string;
  category?: string;
  /** 1차 카테고리(예: 인사 뭐먹지). */
  baseCategory?: string;
  /** 2차(상세) 카테고리 — '번호-이름' 원본(예: 1-코리안바베큐). */
  secondCategory?: string;
  address?: string;
  tel?: string;
  imageUrl?: string;
  imageCount: number;
  /** 키오스크·앱 노출 여부. 응답에 없으면(서버 배포 전) 켜진 것으로 본다. */
  active: boolean;
  /** 검색 대상(상점명 한국어·영어, 업무코드) — 소문자. */
  searchTexts: string[];
  /**
   * 전체 상점 응답 원본. 관리자 단건 조회 API가 없어 목록 응답(ShopResponse 전체)을
   * 그대로 보관했다가 수정 폼을 채우는 데 사용한다.
   */
  raw: Record<string, unknown>;
};

export function mapShopListItemToRow(raw: unknown): ShopRow {
  if (raw == null || typeof raw !== 'object') {
    return { id: '', name: '-', imageCount: 0, active: true, searchTexts: [], raw: {} };
  }
  const o = raw as Record<string, unknown>;

  const id = (o.id ?? o.shopId ?? '') as number | string;
  const kioskId = (o.kioskId ?? o.kiosk_id) as number | string | undefined;
  const name = firstStr(o.shopNameKr, o.shopName, o.name) || '-';

  const base = firstStr(o.baseCategoryKr);
  const second = firstStr(o.secondCategoryKr);
  const category = [base, second].filter(Boolean).join(' / ') || undefined;

  const searchTexts = [name, firstStr(o.shopNameEn), firstStr(o.no)].filter(Boolean).map((t) => t.toLowerCase());

  const address = firstStr(o.addressKr) || undefined;
  const tel = firstStr(o.tel) || undefined;

  const images: { imageUrl?: string }[] = Array.isArray(o.images)
    ? o.images.map((im) => {
        if (!im || typeof im !== 'object') return {};
        const x = im as Record<string, unknown>;
        const u = x.imageUrl ?? x.url ?? x.image_url;
        return { imageUrl: typeof u === 'string' ? u : undefined };
      })
    : [];
  const imageUrl = images.find((im) => im.imageUrl)?.imageUrl;
  const imageCount = images.filter((im) => im.imageUrl).length;
  const active = o.active !== false;

  return {
    id,
    kioskId,
    name,
    category,
    baseCategory: base || undefined,
    secondCategory: second || undefined,
    address,
    tel,
    imageUrl,
    imageCount,
    active,
    searchTexts,
    raw: o,
  };
}
