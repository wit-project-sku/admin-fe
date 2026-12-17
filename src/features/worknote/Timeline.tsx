import { useEffect, useRef, useState } from 'react';
import type { WnProject } from '../../hooks/worknote-api/worknoteTypes';
import type { Col } from './timelineCols';
import { dow, fmtMd, isOff, type HolidayMap } from './worknoteDates';
import { Progress, ProjectTitle } from './worknoteDisplay';
import { STATUS_LABEL, toneOf } from './worknoteFormat';
import t from './Timeline.module.css';
import s from './worknote.module.css';

type Props = {
  list: WnProject[];
  /** 칸 — 일·주·월 보기는 하루씩, 년 보기는 한 달씩 */
  cols: Col[];
  year: boolean;
  colW: number;
  today: string;
  hol: HolidayMap;
  selected: number | null;
  onPick: (id: number) => void;
};

const NAME_W = 440;

/** 기간 타임라인 — 프로젝트 = 가로 막대(상태 색), 안쪽 진한 부분 = 진행률. 쉬는 날은 칸을 흐리게. */
export default function Timeline({ list, cols, year, colW: minColW, today, hol, selected, onPick }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [boxW, setBoxW] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBoxW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const n = cols.length;
  const colW = Math.max(minColW, Math.floor((boxW - NAME_W) / n));
  const todayIdx = cols.findIndex((c) => c.from <= today && today <= c.to);
  const off = (c: Col) => !year && isOff(c.from, hol);

  return (
    <div className={t.tl} ref={box}>
      <div className={t.head}>
        <div className={t.corner} style={{ width: NAME_W }}>
          프로젝트
        </div>
        <div className={t.days}>
          {cols.map((c, i) => {
            const h = hol.get(c.from);
            return (
              <div
                key={c.key}
                className={`${t.d} ${off(c) ? t.off : ''} ${i === todayIdx ? t.td : ''}`}
                style={{ width: colW }}
                title={h ?? undefined}
              >
                {year ? (
                  <b className={s.num}>{+c.from.slice(5, 7)}월</b>
                ) : (
                  <>
                    <span>{dow(c.from)}</span>
                    <b className={s.num}>{+c.from.slice(8)}</b>
                    {h && colW >= 56 && <em className={t.hname}>{h}</em>}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div className={t.body}>
        {/* 쉬는 날 세로 띠 */}
        {cols.map((c, i) =>
          off(c) ? <div key={c.key} className={t.offCol} style={{ left: NAME_W + i * colW, width: colW }} /> : null,
        )}
        {list.length === 0 && (
          <div className={t.row} style={{ cursor: 'default' }}>
            <div className={`${t.name} ${s.note}`} style={{ width: NAME_W }}>
              이 기간에 걸린 프로젝트가 없습니다
            </div>
          </div>
        )}
        {list.map((p) => {
          const st = cols.findIndex((c) => c.to >= p.startDate);
          let en = -1;
          cols.forEach((c, i) => c.from <= p.endDate && (en = i));
          const shown = st >= 0 && en >= st;
          const tone = toneOf(p, today);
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
                <span className={s.spacer} />
                <Progress p={p} today={today} />
              </div>
              <div className={t.track} style={{ width: n * colW }}>
                {shown && (
                  <div
                    className={`${t.bar} ${t[`b_${p.status}`]} ${tone === 'soon' ? t.soon : ''} ${tone === 'over' ? t.over : ''}`}
                    style={{ left: st * colW + 2, width: (en - st + 1) * colW - 4 }}
                    title={`${STATUS_LABEL[p.status]} · ${fmtMd(p.startDate)}–${fmtMd(p.endDate)} · 진행률 ${p.progress ?? '–'}%`}
                  >
                    <i className={t.fill} style={{ width: `${p.progress ?? 0}%` }} />
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {todayIdx >= 0 && <div className={t.now} style={{ left: NAME_W + todayIdx * colW + colW / 2 }} />}
      </div>
    </div>
  );
}
