// 틀린그림찾기 관리 — 사진 합성을 기다리는 동안 키오스크에 나오는 게임의 그림 세트.
//
// 키오스크는 '공통 + 자기 지점' 세트를 내려받아 두고 촬영 때마다 무작위로 고른다.
// 그래서 여기서 바꾼 내용은 앱을 다시 켜거나 밤 동기화가 지나야 화면에 나온다.
import { useMemo, useState } from 'react';
import shared from '@commons/shared.module.css';
import { useChangePuzzleStatus, useDeletePuzzle, useGetPuzzles } from '@/hooks/game-api/usePuzzles';
import type { Puzzle } from '@/hooks/game-api/gameApiTypes';
import PuzzleImage from '@/features/games/PuzzleImage';
import PuzzleManageModal from '@/features/games/PuzzleManageModal';
import { PUZZLE_REGIONS, regionLabel } from '@/features/games/puzzleRegions';
import { apiErrorMessage } from '@/utils/apiErrorMessage';
import s from './PuzzleManagePage.module.css';

type RegionFilter = 'ALL' | number | null;

export default function PuzzleManagePage() {
  const { puzzles, isLoading, error } = useGetPuzzles();
  const { changeStatusAsync, isPending: changing } = useChangePuzzleStatus();
  const { deletePuzzleAsync, isPending: deleting } = useDeletePuzzle();

  const [region, setRegion] = useState<RegionFilter>('ALL');
  const [hiddenOnly, setHiddenOnly] = useState(false);
  const [showAnswers, setShowAnswers] = useState(false);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Puzzle | 'new' | null>(null);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);

  /** 지점별 세트 수(전체 / 노출). */
  const counts = useMemo(() => {
    const map = new Map<number | null, { total: number; active: number }>();
    puzzles.forEach((p) => {
      const c = map.get(p.kioskId) ?? { total: 0, active: 0 };
      c.total += 1;
      if (p.status === 'ACTIVE') c.active += 1;
      map.set(p.kioskId, c);
    });
    return map;
  }, [puzzles]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return puzzles.filter(
      (p) =>
        (region === 'ALL' || p.kioskId === region) &&
        (!hiddenOnly || p.status === 'HIDDEN') &&
        (!q || (p.name ?? '').toLowerCase().includes(q)),
    );
  }, [puzzles, region, hiddenOnly, query]);

  const nextSortOrder = (kioskId: number | null) =>
    puzzles.reduce((max, p) => (p.kioskId === kioskId ? Math.max(max, p.sortOrder) : max), 0) + 1;

  const labelOf = (p: Puzzle) => p.name ?? `세트 ${p.puzzleId}`;

  const toggle = async (p: Puzzle) => {
    const next = p.status === 'ACTIVE' ? 'HIDDEN' : 'ACTIVE';
    try {
      await changeStatusAsync({ id: p.puzzleId, status: next });
      setNotice({ text: `'${labelOf(p)}' 세트를 ${next === 'ACTIVE' ? '노출' : '숨김'}으로 바꿨습니다.`, ok: true });
    } catch (e) {
      setNotice({ text: apiErrorMessage(e, '상태를 바꾸지 못했습니다.'), ok: false });
    }
  };

  const remove = async (p: Puzzle) => {
    if (!window.confirm(`'${labelOf(p)}' 세트(${regionLabel(p.kioskId)})를 삭제할까요? 되돌릴 수 없습니다.`)) return;
    try {
      await deletePuzzleAsync(p.puzzleId);
      setNotice({ text: `'${labelOf(p)}' 세트를 삭제했습니다.`, ok: true });
    } catch (e) {
      setNotice({ text: apiErrorMessage(e, '삭제하지 못했습니다.'), ok: false });
    }
  };

  const common = counts.get(null)?.active ?? 0;
  const own = typeof region === 'number' ? (counts.get(region)?.active ?? 0) : 0;

  return (
    <div>
      <div className={shared.pageHeader}>
        <div>
          <h1 className={shared.pageTitle}>틀린그림찾기 관리</h1>
          <p className={shared.pageSubtitle}>사진 촬영 뒤 기다리는 동안 키오스크에 나오는 게임 그림입니다.</p>
        </div>
      </div>

      <div className={shared.card}>
        <div className={s.toolbar}>
          <div className={s.regions}>
            <button
              type="button"
              className={`${s.region} ${region === 'ALL' ? s.regionOn : ''}`}
              onClick={() => setRegion('ALL')}
            >
              전체 {puzzles.length}
            </button>
            {PUZZLE_REGIONS.map((r) => (
              <button
                key={r.label}
                type="button"
                className={`${s.region} ${region === r.kioskId ? s.regionOn : ''}`}
                onClick={() => setRegion(r.kioskId)}
              >
                {r.label} {counts.get(r.kioskId)?.total ?? 0}
              </button>
            ))}
          </div>
        </div>
        <div className={s.toolbar}>
          <input
            className={s.search}
            placeholder="이름으로 검색"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <label className={s.check}>
            <input type="checkbox" checked={showAnswers} onChange={(e) => setShowAnswers(e.target.checked)} />
            정답 표시
          </label>
          <label className={s.check}>
            <input type="checkbox" checked={hiddenOnly} onChange={(e) => setHiddenOnly(e.target.checked)} />
            숨긴 세트만
          </label>
          <div className={s.spacer} />
          <button type="button" className={s.primaryBtn} onClick={() => setEditing('new')}>
            세트 등록
          </button>
        </div>

        <p className={s.hint}>
          {typeof region === 'number'
            ? `${regionLabel(region)} 키오스크에는 공통 ${common}세트와 지점 ${own}세트, 모두 ${common + own}세트가 나옵니다. `
            : '키오스크에는 공통 세트와 그 지점 세트가 함께 나옵니다. '}
          바꾼 내용은 키오스크 앱을 다시 켜거나 밤 동기화가 지나면 반영됩니다.
        </p>

        {notice && (
          <p className={notice.ok ? s.noticeOk : s.noticeErr} role="alert">
            {notice.text}
          </p>
        )}

        {isLoading ? (
          <p className={s.empty}>불러오는 중…</p>
        ) : error ? (
          <p className={s.noticeErr}>목록을 불러오지 못했습니다.</p>
        ) : rows.length === 0 ? (
          <p className={s.empty}>조건에 맞는 세트가 없습니다.</p>
        ) : (
          <div className={s.grid}>
            {rows.map((p) => (
              <div key={p.puzzleId} className={s.item}>
                <div className={`${s.pair} ${p.status === 'HIDDEN' ? s.dim : ''}`}>
                  <PuzzleImage src={p.imageAUrl} alt={`${labelOf(p)} 원본`} />
                  <PuzzleImage
                    src={p.imageBUrl}
                    alt={`${labelOf(p)} 차이`}
                    diffs={showAnswers ? p.diffs : undefined}
                  />
                </div>
                <div className={s.nameRow}>
                  <span className={s.name}>{labelOf(p)}</span>
                  <span className={p.status === 'ACTIVE' ? s.active : s.inactive}>
                    {p.status === 'ACTIVE' ? '노출' : '숨김'}
                  </span>
                </div>
                <div className={s.meta}>
                  {regionLabel(p.kioskId)} · 순서 {p.sortOrder} · 차이 {p.diffs.length}곳
                </div>
                <div className={s.actions}>
                  <button type="button" className={s.ghostBtn} onClick={() => setEditing(p)}>
                    수정
                  </button>
                  <button type="button" className={s.ghostBtn} disabled={changing} onClick={() => toggle(p)}>
                    {p.status === 'ACTIVE' ? '숨기기' : '노출'}
                  </button>
                  <button type="button" className={s.dangerBtn} disabled={deleting} onClick={() => remove(p)}>
                    삭제
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {editing && (
        <PuzzleManageModal
          puzzle={editing === 'new' ? undefined : editing}
          defaultKioskId={region === 'ALL' ? null : region}
          nextSortOrder={nextSortOrder}
          onClose={() => setEditing(null)}
          onSaved={(text) => {
            setEditing(null);
            setNotice({ text, ok: true });
          }}
        />
      )}
    </div>
  );
}
