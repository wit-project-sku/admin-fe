// 틀린그림 세트 등록·수정 — 그림 두 장을 넣고, 차이 그림(B)을 눌러 정답 위치를 찍는다.
import { useEffect, useState } from 'react';
import { ModalContainer, ModalHeader } from '@components/modal/ModalElements';
import { useSavePuzzle } from '@/hooks/game-api/usePuzzles';
import type { Puzzle, PuzzleDiff, PuzzleStatus } from '@/hooks/game-api/gameApiTypes';
import { apiErrorMessage } from '@/utils/apiErrorMessage';
import PuzzleImage from './PuzzleImage';
import { PUZZLE_REGIONS } from './puzzleRegions';
import s from './PuzzleManageModal.module.css';

/** 키오스크 게임이 한 판에 찾게 하는 개수 — 이보다 적으면 판이 끝나지 않는다. */
const MIN_DIFFS = 5;
const MAX_DIFFS = 30;
const DEFAULT_RADIUS = 0.06;

/** 두 그림의 크기를 잰다. 크기가 다르면 정답 위치가 어긋난다. */
const imageSize = (url: string): Promise<string> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(`${img.naturalWidth}x${img.naturalHeight}`);
    img.onerror = () => reject(new Error('이미지를 열 수 없습니다.'));
    img.src = url;
  });

/** 고른 파일의 미리보기 주소. 파일이 바뀌거나 창이 닫히면 해제한다. */
function usePreview(file: File | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url;
}

type Props = {
  /** 없으면 새 세트 등록. */
  puzzle?: Puzzle;
  defaultKioskId: number | null;
  nextSortOrder: (kioskId: number | null) => number;
  onClose: () => void;
  onSaved: (message: string) => void;
};

export default function PuzzleManageModal({ puzzle, defaultKioskId, nextSortOrder, onClose, onSaved }: Props) {
  const { savePuzzleAsync, isPending } = useSavePuzzle();
  const [name, setName] = useState(puzzle?.name ?? '');
  const [kioskId, setKioskId] = useState<number | null>(puzzle ? puzzle.kioskId : defaultKioskId);
  const [status, setStatus] = useState<PuzzleStatus>(puzzle?.status ?? 'ACTIVE');
  const [sortOrder, setSortOrder] = useState(String(puzzle?.sortOrder ?? nextSortOrder(defaultKioskId)));
  const [diffs, setDiffs] = useState<PuzzleDiff[]>(puzzle?.diffs ?? []);
  const [selected, setSelected] = useState<number | null>(null);
  const [fileA, setFileA] = useState<File | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const srcA = usePreview(fileA) ?? puzzle?.imageAUrl ?? null;
  const srcB = usePreview(fileB) ?? puzzle?.imageBUrl ?? null;
  // 목록에 없는 지점(사내 단말 등)에 등록된 세트도 지점이 바뀌지 않게 보여 준다.
  const regions = PUZZLE_REGIONS.some((r) => r.kioskId === kioskId)
    ? PUZZLE_REGIONS
    : [...PUZZLE_REGIONS, { kioskId, label: `키오스크 ${kioskId}` }];

  const addDiff = (x: number, y: number) => {
    if (diffs.length >= MAX_DIFFS) return;
    setDiffs([...diffs, { x: Number(x.toFixed(4)), y: Number(y.toFixed(4)), radius: DEFAULT_RADIUS }]);
    setSelected(diffs.length);
  };
  const removeDiff = (index: number) => {
    setDiffs(diffs.filter((_, i) => i !== index));
    setSelected(null);
  };
  const resizeDiff = (index: number, radius: number) =>
    setDiffs(diffs.map((d, i) => (i === index ? { ...d, radius } : d)));

  const save = async () => {
    const order = Number(sortOrder);
    if (!name.trim()) return setError('이름을 입력해 주세요.');
    if (sortOrder.trim() === '' || !Number.isInteger(order) || order < 0)
      return setError('순서는 0 이상의 정수여야 합니다.');
    if (!srcA || !srcB) return setError('원본과 차이 그림을 모두 넣어 주세요.');
    if (puzzle && !fileA !== !fileB) return setError('그림을 바꾸려면 원본과 차이 그림을 함께 넣어 주세요.');
    if (diffs.length < MIN_DIFFS) return setError(`정답 위치를 ${MIN_DIFFS}곳 이상 찍어 주세요.`);
    try {
      if (fileA && fileB && (await imageSize(srcA)) !== (await imageSize(srcB)))
        return setError('두 그림의 크기가 다릅니다. 같은 크기로 맞춰 주세요.');
      setError(null);
      await savePuzzleAsync({
        id: puzzle?.puzzleId,
        body: { name: name.trim(), kioskId, status, sortOrder: order, diffs },
        imageA: fileA,
        imageB: fileB,
      });
      onSaved(`'${name.trim()}' 세트를 ${puzzle ? '수정' : '등록'}했습니다.`);
    } catch (e) {
      setError(apiErrorMessage(e, '저장하지 못했습니다.'));
    }
  };

  return (
    <ModalContainer onClose={isPending ? undefined : onClose} modalClassName={s.modal}>
      <ModalHeader title={puzzle ? '틀린그림 세트 수정' : '틀린그림 세트 등록'} onClose={isPending ? undefined : onClose} />
      <div className={s.body}>
        <div className={s.fields}>
          <label className={`${s.field} ${s.wide}`}>
            <span className={s.label}>이름</span>
            <input className={s.input} value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className={s.field}>
            <span className={s.label}>지점</span>
            <select
              className={s.input}
              value={kioskId ?? ''}
              onChange={(e) => {
                const next = e.target.value === '' ? null : Number(e.target.value);
                setKioskId(next);
                if (!puzzle) setSortOrder(String(nextSortOrder(next)));
              }}
            >
              {regions.map((r) => (
                <option key={r.label} value={r.kioskId ?? ''}>
                  {r.kioskId === null ? '공통(모든 지점)' : r.label}
                </option>
              ))}
            </select>
          </label>
          <label className={s.field}>
            <span className={s.label}>순서</span>
            <input
              className={s.input}
              type="number"
              min={0}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            />
          </label>
          <label className={s.field}>
            <span className={s.label}>상태</span>
            <select className={s.input} value={status} onChange={(e) => setStatus(e.target.value as PuzzleStatus)}>
              <option value="ACTIVE">노출</option>
              <option value="HIDDEN">숨김</option>
            </select>
          </label>
        </div>

        <div className={s.images}>
          <div className={s.imageCol}>
            <label className={s.field}>
              <span className={s.label}>원본 그림</span>
              <input type="file" accept="image/*" onChange={(e) => setFileA(e.target.files?.[0] ?? null)} />
            </label>
            {srcA ? <PuzzleImage src={srcA} alt="원본" /> : <div className={s.placeholder}>원본 그림을 넣어 주세요</div>}
          </div>
          <div className={s.imageCol}>
            <label className={s.field}>
              <span className={s.label}>차이 그림</span>
              <input type="file" accept="image/*" onChange={(e) => setFileB(e.target.files?.[0] ?? null)} />
            </label>
            {srcB ? (
              <PuzzleImage
                src={srcB}
                alt="차이"
                diffs={diffs}
                selected={selected}
                onPick={addDiff}
                onSelect={setSelected}
              />
            ) : (
              <div className={s.placeholder}>차이 그림을 넣어 주세요</div>
            )}
          </div>
          <div className={s.answers}>
            <span className={s.label}>정답 위치 {diffs.length}곳</span>
            <p className={s.help}>
              차이 그림을 누르면 추가됩니다. {MIN_DIFFS}곳 이상이어야 하고, 게임은 이 중 {MIN_DIFFS}곳을 찾으면 끝납니다.
            </p>
            {diffs.map((d, i) => (
              <div key={i} className={`${s.answer} ${selected === i ? s.answerOn : ''}`} onClick={() => setSelected(i)}>
                <b className={s.answerNo}>{i + 1}</b>
                <input
                  type="range"
                  min={0.03}
                  max={0.15}
                  step={0.0025}
                  value={d.radius}
                  aria-label={`${i + 1}번 크기`}
                  onChange={(e) => resizeDiff(i, Number(e.target.value))}
                />
                <button
                  type="button"
                  className={s.removeBtn}
                  onClick={(e) => {
                    e.stopPropagation();
                    removeDiff(i);
                  }}
                >
                  삭제
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className={s.footer}>
        <span className={s.error} role="alert">
          {error}
        </span>
        <button type="button" className={s.ghostBtn} onClick={onClose} disabled={isPending}>
          취소
        </button>
        <button type="button" className={s.primaryBtn} onClick={save} disabled={isPending}>
          {isPending ? '저장 중…' : '저장'}
        </button>
      </div>
    </ModalContainer>
  );
}
