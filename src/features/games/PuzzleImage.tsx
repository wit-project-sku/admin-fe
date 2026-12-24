import type { MouseEvent } from 'react';
import type { PuzzleDiff } from '@/hooks/game-api/gameApiTypes';
import s from './PuzzleImage.module.css';

type Props = {
  src: string;
  alt: string;
  /** 넘기면 정답 동그라미를 겹쳐 그린다. */
  diffs?: PuzzleDiff[];
  selected?: number | null;
  /** 넘기면 그림을 눌러 좌표를 찍을 수 있다(0~1). */
  onPick?: (x: number, y: number) => void;
  onSelect?: (index: number) => void;
};

/** 틀린그림 한 장 + 정답 동그라미. radius 는 가로 기준 비율이라 지름을 width % 로 주고 정사각형으로 둔다. */
export default function PuzzleImage({ src, alt, diffs, selected, onPick, onSelect }: Props) {
  const pick = (e: MouseEvent<HTMLDivElement>) => {
    if (!onPick) return;
    const r = e.currentTarget.getBoundingClientRect();
    onPick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  };
  return (
    <div className={`${s.box} ${onPick ? s.pickable : ''}`} onClick={pick}>
      <img src={src} alt={alt} className={s.img} loading="lazy" draggable={false} />
      {diffs?.map((d, i) => (
        <span
          key={i}
          className={`${s.ring} ${selected === i ? s.ringOn : ''}`}
          style={{ left: `${d.x * 100}%`, top: `${d.y * 100}%`, width: `${d.radius * 200}%` }}
          onClick={
            onSelect
              ? (e) => {
                  e.stopPropagation();
                  onSelect(i);
                }
              : undefined
          }
        >
          {i + 1}
        </span>
      ))}
    </div>
  );
}
