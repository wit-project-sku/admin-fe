import type { ShopRow } from './shopsListMappers';

export type FilterOption = { key: string; label: string };

/** 정렬 — asc·desc 는 목록 조회 API 의 `order` 값 그대로. default 는 order 를 보내지 않는다(키오스크 표시 순서). */
export type ShopSortKey = 'default' | 'desc' | 'asc';
export type ShopActiveFilterKey = 'all' | 'active' | 'inactive';

export const SHOP_SORT_FILTERS: { key: ShopSortKey; label: string }[] = [
  { key: 'default', label: '기본순' },
  { key: 'desc', label: '최신순' },
  { key: 'asc', label: '오래된순' },
];

export const SHOP_ACTIVE_FILTERS: { key: ShopActiveFilterKey; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'active', label: '활성' },
  { key: 'inactive', label: '비활성' },
];

/** 실제 카테고리 이름과 겹치지 않도록 접두어를 붙여 구분한다. */
export const ALL_CATEGORY_KEY = 'all';
const UNCATEGORIZED_KEY = 'none';
const NUMBER_PREFIX = /^(\d+)\s*-\s*/;

/** 필터에 쓰는 카테고리 이름 — 2차(상세) 카테고리에서 앞 번호를 뗀 값. 2차가 비어 있으면 1차로 대신한다. */
const categoryNameOf = (row: ShopRow) => row.secondCategory?.replace(NUMBER_PREFIX, '') || row.baseCategory;
const categoryNumberOf = (row: ShopRow) => Number(row.secondCategory?.match(NUMBER_PREFIX)?.[1] ?? Infinity);
const categoryKeyOf = (row: ShopRow) => {
  const name = categoryNameOf(row);
  return name ? `category:${name}` : UNCATEGORIZED_KEY;
};

/** 번호는 1차 카테고리마다 따로 매기므로 1차 → 번호 → 이름 순으로 늘어놓는다. */
function compareCategory(a: ShopRow, b: ShopRow): number {
  const byBase = (a.baseCategory ?? '').localeCompare(b.baseCategory ?? '', 'ko');
  if (byBase !== 0) return byBase;
  const [numA, numB] = [categoryNumberOf(a), categoryNumberOf(b)];
  if (numA !== numB) return numA < numB ? -1 : 1;
  return (categoryNameOf(a) ?? '').localeCompare(categoryNameOf(b) ?? '', 'ko');
}

/** 목록에 실제로 있는 상세 카테고리로 버튼을 만든다(이름이 같으면 하나로). 카테고리가 빈 상점이 있으면 끝에 '미분류'를 붙인다. */
export function buildCategoryOptions(rows: ShopRow[]): FilterOption[] {
  const names = new Set([...rows].sort(compareCategory).flatMap((r) => categoryNameOf(r) ?? []));
  return [
    { key: ALL_CATEGORY_KEY, label: '전체' },
    ...[...names].map((name) => ({ key: `category:${name}`, label: name })),
    ...(rows.some((r) => !categoryNameOf(r)) ? [{ key: UNCATEGORIZED_KEY, label: '미분류' }] : []),
  ];
}

export type ShopListFilters = {
  category: string;
  active: ShopActiveFilterKey;
  keyword: string;
};

/** 받은 순서(서버 정렬)를 유지한 채 조건에 맞는 상점만 남긴다. */
export function filterShops(rows: ShopRow[], { category, active, keyword }: ShopListFilters): ShopRow[] {
  const needle = keyword.trim().toLowerCase();
  return rows.filter(
    (r) =>
      (category === ALL_CATEGORY_KEY || categoryKeyOf(r) === category) &&
      (active === 'all' || r.active === (active === 'active')) &&
      (!needle || r.searchTexts.some((t) => t.includes(needle))),
  );
}
