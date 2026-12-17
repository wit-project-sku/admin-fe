import { useState, useMemo, useEffect, useCallback } from 'react';
import { useGetKioskShops } from '../../hooks/shop-api/useGetKioskShops';
import { useDeleteShop } from '../../hooks/shop-api/useDeleteShop';
import { useToggleShopActive } from '../../hooks/shop-api/useToggleShopActive';
import { useGetKiosks } from '../../hooks/useGetKiosks';
import { unwrapList } from '../../utils/unwrapApi';
import { mapShopListItemToRow, type ShopRow } from './shopsListMappers';
import {
  ALL_CATEGORY_KEY,
  buildCategoryOptions,
  filterShops,
  type ShopActiveFilterKey,
  type ShopSortKey,
} from './shopsListFilters';
import { SHOP_PAGE_SIZE, SHOP_TABLE_MESSAGES } from './shopsListConfig';

export type KioskOption = { key: string; label: string };

export function useShopsManageList() {
  const [selectedKioskId, setSelectedKioskId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<ShopSortKey>('default');
  const [category, setCategory] = useState(ALL_CATEGORY_KEY);
  const [activeFilter, setActiveFilter] = useState<ShopActiveFilterKey>('all');
  const [page, setPage] = useState(1);

  const [showManageModal, setShowManageModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [selectedShop, setSelectedShop] = useState<ShopRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { data: kiosksData, isLoading: kiosksLoading } = useGetKiosks();
  const kioskOptions = useMemo<KioskOption[]>(() => {
    const list = unwrapList(kiosksData) as { id?: number | string; name?: string }[];
    return list
      .filter((k) => k?.id != null)
      .map((k) => ({ key: String(k.id), label: String(k.name ?? `키오스크 ${k.id}`) }));
  }, [kiosksData]);

  // 키오스크 목록이 로드되면 첫 번째 키오스크를 기본 선택한다.
  useEffect(() => {
    if (selectedKioskId == null && kioskOptions.length > 0) {
      setSelectedKioskId(Number(kioskOptions[0].key));
    }
  }, [kioskOptions, selectedKioskId]);

  const { data, isLoading, error, refetch } = useGetKioskShops(
    selectedKioskId,
    sort === 'default' ? undefined : sort,
  );
  const { deleteShopAsync } = useDeleteShop();
  const { toggleShopActiveAsync } = useToggleShopActive();
  // 요청 중인 상점 id — 같은 행을 연달아 눌러 요청이 엇갈리지 않게 그동안 스위치를 잠근다.
  const [togglingIds, setTogglingIds] = useState<ReadonlySet<string>>(() => new Set());

  const allShops = useMemo(() => (data?.data?.content ?? []).map(mapShopListItemToRow), [data]);
  const categoryOptions = useMemo(() => buildCategoryOptions(allShops), [allShops]);
  // 고른 카테고리의 마지막 상점을 지우거나 옮기면 버튼이 사라지므로 '전체'로 본다.
  const selectedCategory = categoryOptions.some((o) => o.key === category) ? category : ALL_CATEGORY_KEY;

  const filteredShops = useMemo(
    () => filterShops(allShops, { category: selectedCategory, active: activeFilter, keyword: search }),
    [allShops, selectedCategory, activeFilter, search],
  );
  const totalCount = filteredShops.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / SHOP_PAGE_SIZE));
  // 삭제·노출 전환으로 목록이 줄면 마지막 페이지로 맞춘다.
  const currentPage = Math.min(page, totalPages);
  const displayedShops = useMemo(
    () => filteredShops.slice((currentPage - 1) * SHOP_PAGE_SIZE, currentPage * SHOP_PAGE_SIZE),
    [filteredShops, currentPage],
  );

  // 조건이 바뀌면 1페이지로.
  const setKiosk = useCallback((key: string) => {
    setSelectedKioskId(Number(key));
    setCategory(ALL_CATEGORY_KEY); // 카테고리 종류는 키오스크마다 다르다.
    setPage(1);
  }, []);

  const changeSearch = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const changeSort = useCallback((key: string) => {
    setSort(key as ShopSortKey);
    setPage(1);
  }, []);

  const changeCategory = useCallback((key: string) => {
    setCategory(key);
    setPage(1);
  }, []);

  const changeActiveFilter = useCallback((key: string) => {
    setActiveFilter(key as ShopActiveFilterKey);
    setPage(1);
  }, []);

  const openCreate = useCallback(() => {
    setModalMode('create');
    setSelectedShop(null);
    setShowManageModal(true);
  }, []);

  const openEdit = useCallback((s: ShopRow) => {
    setSelectedShop(s);
    setModalMode('edit');
    setShowManageModal(true);
  }, []);

  const openDelete = useCallback((s: ShopRow) => {
    setSelectedShop(s);
    setShowDeleteModal(true);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (selectedShop?.id == null) return;
    setIsDeleting(true);
    try {
      await deleteShopAsync(selectedShop.id);
      setShowDeleteModal(false);
      refetch();
    } catch {
      alert(SHOP_TABLE_MESSAGES.deleteFailed);
    } finally {
      setIsDeleting(false);
    }
  }, [selectedShop, deleteShopAsync, refetch]);

  // 확인 없이 바로 바꾼다(다시 누르면 되돌아가므로). 화면은 캐시를 먼저 고치고, 실패하면 훅이 되돌린다.
  const toggleActive = useCallback(
    async (s: ShopRow) => {
      const key = String(s.id);
      if (s.id === '' || togglingIds.has(key)) return;
      setTogglingIds((prev) => new Set(prev).add(key));
      try {
        await toggleShopActiveAsync({ shopId: s.id, active: !s.active });
      } catch {
        alert(SHOP_TABLE_MESSAGES.toggleActiveFailed);
      } finally {
        setTogglingIds((prev) => {
          const next = new Set(prev);
          next.delete(key);
          return next;
        });
      }
    },
    [togglingIds, toggleShopActiveAsync],
  );

  return {
    selectedKioskId,
    kioskOptions,
    setKiosk,
    search,
    setSearch: changeSearch,
    sort,
    setSort: changeSort,
    category: selectedCategory,
    categoryOptions,
    setCategory: changeCategory,
    activeFilter,
    setActiveFilter: changeActiveFilter,
    page: currentPage,
    setPage,
    loading: isLoading || (kiosksLoading && selectedKioskId == null),
    hasError: Boolean(error),
    noKiosk: !kiosksLoading && kioskOptions.length === 0,
    displayedShops,
    emptyMessage: allShops.length > 0 ? SHOP_TABLE_MESSAGES.noMatch : SHOP_TABLE_MESSAGES.empty,
    totalPages,
    totalCount,
    showManageModal,
    setShowManageModal,
    showDeleteModal,
    setShowDeleteModal,
    modalMode,
    selectedShop,
    isDeleting,
    openCreate,
    openEdit,
    openDelete,
    confirmDelete,
    toggleActive,
    togglingIds,
    refetch,
  };
}
