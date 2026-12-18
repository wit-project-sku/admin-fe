import type { WnProject } from '../../hooks/worknote-api/worknoteTypes';
import type { View } from './ViewMenu';
import {
  addDays,
  addMonths,
  dow,
  fmtMd,
  isOff,
  isWeekend,
  lastOfMonth,
  sundayOf,
  type HolidayMap,
  todayKst,
} from './worknoteDates';
import { PriorityChip, scheduleText } from './worknoteDisplay';
import { titleText } from './worknoteFormat';
import c from './Calendar.module.css';
import s from './worknote.module.css';

type Props = {
  view: View;
  /** 보기의 첫날(일=그날, 주=일요일, 월=1일, 년=1월 1일) */
  from: string;
  weekends: boolean;
  projects: WnProject[];
  today: string;
  hol: HolidayMap;
  onOpen: (projectId: number) => void;
  onGo: (view: View, date: string) => void;
};

const WD = ['일', '월', '화', '수', '목', '금', '토'];
const PRO = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 } as const;
const range = (a: string, b: string) => {
  const r: string[] = [];
  for (let d = a; d <= b; d = addDays(d, 1)) r.push(d);
  return r;
};

/** 막대가 끝나는 날 — 지연이면 오늘까지 늘린다 */
const barEnd = (p: WnProject) => (p.delayDays > 0 ? todayKst() : p.endDate);

/** 기간이 겹치지 않는 프로젝트끼리 한 줄에 — 구글 캘린더의 종일 일정처럼 */
function lanes(list: WnProject[], a: string, b: string) {
  const out: WnProject[][] = [];
  list
    .filter((p) => barEnd(p) >= a && p.startDate <= b)
    .sort((x, y) => PRO[x.priority] - PRO[y.priority] || x.startDate.localeCompare(y.startDate))
    .forEach((p) => {
      let li = out.findIndex((l) => l.every((q) => barEnd(q) < p.startDate || q.startDate > barEnd(p)));
      if (li < 0) li = out.push([]) - 1;
      out[li].push(p);
    });
  return out;
}

/**
 * 보이는 날 중 프로젝트 기간 안의 업무일이 이어지는 구간 [시작 칸, 끝 칸, 지연 구간인지] — 주말·공휴일에서 끊는다.
 * 지연이면 끝일 다음 날부터 오늘까지를 지연 구간으로 따로 낸다.
 */
function segments(p: WnProject, days: string[], hol: HolidayMap) {
  const out: [number, number, boolean][] = [];
  const end = barEnd(p);
  days.forEach((d, i) => {
    if (d < p.startDate || d > end || isOff(d, hol)) return;
    const over = d > p.endDate;
    const last = out[out.length - 1];
    if (last && last[1] === i - 1 && last[2] === over) last[1] = i;
    else out.push([i, i, over]);
  });
  return out;
}

export default function Calendar(props: Props) {
  if (props.view === 'month') return <MonthView {...props} />;
  if (props.view === 'year') return <YearView {...props} />;
  return <WeekView {...props} />;
}

/** 프로젝트 줄들 — 한 줄 = 칸 나눔 격자. 이름이 길면 줄을 바꿔 다 보인다 */
function Lanes({
  list,
  days,
  hol,
  onOpen,
  max,
  onMore,
}: {
  list: WnProject[][];
  days: string[];
  hol: HolidayMap;
  onOpen: (id: number) => void;
  max?: number;
  onMore?: () => void;
}) {
  const cols = { gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` };
  const shown = max ? list.slice(0, max) : list;
  const more = list.length - shown.length;
  return (
    <>
      {shown.map((l, i) => (
        <div key={i} className={c.lane} style={cols}>
          {l.flatMap((p) =>
            segments(p, days, hol).map(([a, b, over], i) =>
              over ? (
                <button
                  key={`${p.id}-${a}-over`}
                  type='button'
                  className={`${c.bar} ${c.over} ${p.startDate < days[a] ? c.cutL : ''} ${barEnd(p) > days[b] ? c.cutR : ''}`}
                  style={{ gridColumn: `${a + 1} / ${b + 2}` }}
                  title={`${titleText(p.ownerName, p.title)} · 끝일 ${fmtMd(p.endDate)} · ${p.delayDays}일 지연`}
                  onClick={() => onOpen(p.id)}
                >
                  {/* 끝일이 화면 앞이라 원래 막대가 안 보이면 지연 구간에 이름을 단다 */}
                  {i === 0 && <span className={c.bt}>{titleText(p.ownerName, p.title)}</span>}
                  {barEnd(p) <= days[b] && <span className={c.overT}>+{p.delayDays}일 지연</span>}
                </button>
              ) : (
                <button
                  key={`${p.id}-${a}`}
                  type='button'
                  className={`${c.bar} ${c[`st_${p.status}`]} ${p.startDate < days[a] ? c.cutL : ''} ${barEnd(p) > days[b] ? c.cutR : ''}`}
                  style={{ gridColumn: `${a + 1} / ${b + 2}` }}
                  title={`${titleText(p.ownerName, p.title)} · ${fmtMd(p.startDate)} – ${fmtMd(p.endDate)}`}
                  onClick={() => onOpen(p.id)}
                >
                  <span className={c.fill} style={{ width: `${p.progress}%` }} />
                  <PriorityChip priority={p.priority} />
                  <span className={c.bt}>{titleText(p.ownerName, p.title)}</span>
                  <span className={`${c.bp} ${s.num}`}>
                    {p.status === 'DONE' && p.doneDiffDays != null && p.endDate <= days[b]
                      ? scheduleText(p)?.text.replace(' 완료', '')
                      : `${p.progress}%`}
                  </span>
                </button>
              ),
            ),
          )}
        </div>
      ))}
      {more > 0 && (
        <button type='button' className={c.more} onClick={onMore}>
          +{more}줄 더
        </button>
      )}
    </>
  );
}

/** 일·주 보기 — 날짜 머리 + 프로젝트 막대. 일 보기는 한 칸짜리 주 보기 */
function WeekView({ view, from, weekends, projects, today, hol, onOpen, onGo }: Props) {
  const days = view === 'day' ? [from] : range(from, addDays(from, 6)).filter((d) => weekends || !isWeekend(d));
  const cols = { gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` };
  const L = lanes(projects, days[0], days[days.length - 1]);
  return (
    <div>
      <div className={c.hd} style={cols}>
        {days.map((d) => (
          <button
            key={d}
            type='button'
            className={`${d === today ? c.today : ''} ${isOff(d, hol) ? c.off : ''}`}
            onClick={() => onGo('day', d)}
            disabled={view === 'day'}
            title={view === 'day' ? undefined : `${fmtMd(d)} 하루 보기`}
          >
            <span>{dow(d)}</span>
            <b className={s.num}>{+d.slice(8)}</b>
            <small>{hol.get(d) ?? ''}</small>
          </button>
        ))}
      </div>
      <div className={c.body}>
        <div className={c.cols} style={cols}>
          {days.map((d) => (
            <i key={d} className={`${isOff(d, hol) ? c.off : ''} ${d === today ? c.today : ''}`} />
          ))}
        </div>
        <Lanes list={L} days={days} hol={hol} onOpen={onOpen} />
        {L.length === 0 && <p className={c.empty}>{view === 'day' ? '이날' : '이 주에'} 걸친 프로젝트가 없습니다</p>}
      </div>
    </div>
  );
}

const MAX_LANES = 3;

function MonthView({ from, weekends, projects, today, hol, onOpen, onGo }: Props) {
  const m = from.slice(0, 7);
  const last = lastOfMonth(from);
  const weeks: string[] = [];
  for (let w = sundayOf(from); w <= last; w = addDays(w, 7)) weeks.push(w);
  const wd = WD.filter((_, i) => weekends || (i !== 0 && i !== 6));
  const cols = { gridTemplateColumns: `repeat(${wd.length}, minmax(0, 1fr))` };
  return (
    <div>
      <div className={c.mhd} style={cols}>
        {wd.map((w) => (
          <div key={w}>{w}</div>
        ))}
      </div>
      {weeks.map((w) => {
        const days = range(w, addDays(w, 6)).filter((d) => weekends || !isWeekend(d));
        return (
          <div key={w} className={c.mrow}>
            <div className={c.cols} style={cols}>
              {days.map((d) => (
                <button
                  key={d}
                  type='button'
                  className={`${isOff(d, hol) ? c.off : ''}`}
                  onClick={() => onGo('day', d)}
                  aria-label={`${fmtMd(d)} 하루 보기`}
                />
              ))}
            </div>
            <div className={c.dnRow} style={cols}>
              {days.map((d) => (
                <span key={d} className={`${c.dn} ${d.slice(0, 7) !== m ? c.out : ''} ${d === today ? c.today : ''}`}>
                  <b className={s.num}>{+d.slice(8)}</b>
                  <small>{hol.get(d) ?? ''}</small>
                </span>
              ))}
            </div>
            <Lanes
              list={lanes(projects, days[0], days[days.length - 1])}
              days={days}
              hol={hol}
              onOpen={onOpen}
              max={MAX_LANES}
              onMore={() => onGo('week', w)}
            />
          </div>
        );
      })}
    </div>
  );
}

function YearView({ from, projects, today, hol, onGo }: Props) {
  // 프로젝트가 걸친 업무일에 점
  const has = (d: string) => !isOff(d, hol) && projects.some((p) => p.startDate <= d && barEnd(p) >= d);
  return (
    <div className={c.yr}>
      {Array.from({ length: 12 }, (_, i) => {
        const first = addMonths(from, i);
        const m = first.slice(0, 7);
        const cells: string[] = [];
        for (let d = sundayOf(first); d <= lastOfMonth(first) || cells.length % 7; d = addDays(d, 1)) cells.push(d);
        return (
          <div key={m} className={c.ym}>
            <h5>{i + 1}월</h5>
            <div className={c.mgrid}>
              {WD.map((w) => (
                <span key={w} className={c.wd}>
                  {w}
                </span>
              ))}
              {cells.map((d) => {
                const inM = d.slice(0, 7) === m;
                return (
                  <button
                    key={d}
                    type='button'
                    className={`${c.d} ${inM ? '' : c.out} ${isWeekend(d) ? c.we : ''} ${inM && hol.has(d) ? c.hol : ''} ${d === today ? c.dToday : ''} ${inM && has(d) ? c.has : ''}`}
                    title={hol.get(d)}
                    onClick={() => onGo('day', d)}
                  >
                    {+d.slice(8)}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
