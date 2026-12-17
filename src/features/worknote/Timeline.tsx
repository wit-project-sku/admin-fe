import { useEffect, useRef, useState } from 'react';
import type { WnTimelineProject } from '../../hooks/worknote-api/worknoteTypes';
import { addDays, dayLabel, daysBetween, dow, fmtMd } from './worknoteDates';
import { ProjectTitle } from './worknoteDisplay';
import { progressOf } from './worknoteFormat';
import t from './Timeline.module.css';
import s from './worknote.module.css';

type Props = {
  list: WnTimelineProject[];
  from: string;
  days: number;
  /** 날짜 칸 최소 폭 — 화면이 넓으면 남는 폭만큼 늘린다 */
  colW: number;
  today: string;
  selected: number | null;
  onPick: (id: number) => void;
};

const NAME_W = 420;

/** 기간 타임라인 — 프로젝트 = 가로 막대, 오늘 세로선, 업무를 적은 날 점. */
export default function Timeline({ list, from, days, colW: minColW, today, selected, onPick }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [boxW, setBoxW] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBoxW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const colW = Math.max(minColW, Math.floor((boxW - NAME_W) / days));
  const dates = Array.from({ length: days }, (_, i) => addDays(from, i));
  const todayIdx = daysBetween(from, today);
  const showNow = todayIdx >= 0 && todayIdx < days;

  return (
    <div className={t.tl} ref={box}>
      <div className={t.head}>
        <div className={t.corner} style={{ width: NAME_W }}>
          프로젝트
        </div>
        <div className={t.days}>
          {dates.map((d) => {
            const wk = ['토', '일'].includes(dow(d));
            return (
              <div key={d} className={`${t.d} ${wk ? t.wk : ''} ${d === today ? t.td : ''}`} style={{ width: colW }}>
                <span>{dow(d)}</span>
                <b className={s.num}>{+d.slice(8)}</b>
              </div>
            );
          })}
        </div>
      </div>
      <div className={t.body}>
        {list.length === 0 && (
          <div className={t.row} style={{ cursor: 'default' }}>
            <div className={`${t.name} ${s.note}`} style={{ width: NAME_W }}>
              이 기간에 걸린 프로젝트가 없습니다
            </div>
          </div>
        )}
        {list.map((p) => {
          const st = Math.max(daysBetween(from, p.startDate), 0);
          const en = Math.min(daysBetween(from, p.endDate), days - 1);
          if (en < 0 || st > days - 1) return null;
          const soon = progressOf(p, today).tone === 'soon';
          const dots = new Set(p.entryDates);
          return (
            <div
              key={p.id}
              role='button'
              tabIndex={0}
              className={`${t.row} ${selected === p.id ? t.sel : ''}`}
              onClick={() => onPick(p.id)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPick(p.id))}
            >
              <div className={t.name} style={{ width: NAME_W }}>
                <ProjectTitle p={p} />
              </div>
              <div className={t.track} style={{ width: days * colW }}>
                <div
                  className={`${t.bar} ${p.mine ? t.me : ''} ${p.status === 'ON_HOLD' ? t.hold : ''} ${soon ? t.soon : ''}`}
                  style={{ left: st * colW + 2, width: (en - st + 1) * colW - 4 }}
                  title={`${fmtMd(p.startDate)}–${fmtMd(p.endDate)}`}
                />
                {dates.map((d, i) =>
                  dots.has(d) ? (
                    <span key={d} className={t.dot} style={{ left: i * colW + colW / 2 - 5 }} title={dayLabel(d)} />
                  ) : null,
                )}
              </div>
            </div>
          );
        })}
        {showNow && <div className={t.now} style={{ left: NAME_W + todayIdx * colW + colW / 2 }} />}
      </div>
    </div>
  );
}
