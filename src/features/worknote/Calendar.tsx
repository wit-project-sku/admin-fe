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
  mondayOf,
  type HolidayMap,
  todayKst,
} from './worknoteDates';
import { PriorityChip, scheduleText } from './worknoteDisplay';
import { ownerTitle, priorityRank, titleText } from './worknoteFormat';
import { groupByTeam, teamName } from './teamGroups';
import c from './Calendar.module.css';
import s from './worknote.module.css';

type Props = {
  view: View;
  /** 보기의 첫날(일=그날, 주=월요일, 월=1일, 년=1월 1일) */
  from: string;
  weekends: boolean;
  projects: WnProject[];
  today: string;
  hol: HolidayMap;
  /** 팀별로 묶기 — 일·주 보기에서만 */
  byTeam?: boolean;
  onOpen: (projectId: number) => void;
  onGo: (view: View, date: string) => void;
};

const WD = ['월', '화', '수', '목', '금', '토', '일'];
const range = (a: string, b: string) => {
  const r: string[] = [];
  for (let d = a; d <= b; d = addDays(d, 1)) r.push(d);
  return r;
};

/**
 * 빗금 구간 — 계획과 실제가 어긋난 날들. 막대 색은 상태 색 그대로 두고 이 구간에만 빗금을 친다.
 * 지연(진행 중만, 보류는 세지 않음): 끝일 다음 날 ~ 오늘 · 늦게 완료: 끝일 다음 날 ~ 완료일 · 일찍 완료: 완료일 다음 날 ~ 끝일
 */
function hatchOf(p: WnProject): [string, string] | null {
  if (p.status !== 'DONE') return p.delayDays > 0 ? [addDays(p.endDate, 1), todayKst()] : null;
  if (!p.doneOn || !p.doneDiffDays) return null;
  return p.doneDiffDays > 0 ? [addDays(p.doneOn, 1), p.endDate] : [addDays(p.endDate, 1), p.doneOn];
}
/** 막대가 끝나는 날 — 빗금 구간까지 */
const barEnd = (p: WnProject) => {
  const h = hatchOf(p);
  return h && h[1] > p.endDate ? h[1] : p.endDate;
};

/** 기간이 겹치지 않는 프로젝트끼리 한 줄에 — 구글 캘린더의 종일 일정처럼 */
function lanes(list: WnProject[], a: string, b: string) {
  const out: WnProject[][] = [];
  list
    .filter((p) => barEnd(p) >= a && p.startDate <= b)
    .sort((x, y) => priorityRank(x) - priorityRank(y) || x.startDate.localeCompare(y.startDate))
    .forEach((p) => {
      let li = out.findIndex((l) => l.every((q) => barEnd(q) < p.startDate || q.startDate > barEnd(p)));
      if (li < 0) li = out.push([]) - 1;
      out[li].push(p);
    });
  return out;
}

/**
 * 보이는 날 중 프로젝트 기간 안의 업무일이 이어지는 구간 [시작 칸, 끝 칸, 빗금 구간인지] — 주말·공휴일에서 끊는다.
 * 빗금 구간(hatchOf)은 따로 낸다.
 */
function segments(p: WnProject, days: string[], hol: HolidayMap) {
  const out: [number, number, boolean][] = [];
  const end = barEnd(p);
  const h = hatchOf(p);
  days.forEach((d, i) => {
    if (d < p.startDate || d > end || isOff(d, hol)) return;
    const over = !!h && d >= h[0] && d <= h[1];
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
          {l.flatMap((p) => {
            const seg = segments(p, days, hol);
            const sch = scheduleText(p);
            return seg.map(([a, b, over], i) => {
              // 빗금 구간과 맞닿은 쪽은 이음매 없이 붙인다
              const joinL = i > 0 && seg[i - 1][1] === a - 1;
              const joinR = i < seg.length - 1 && seg[i + 1][0] === b + 1;
              const cls = `${c.bar} ${c[`st_${p.status}`]} ${p.startDate < days[a] || joinL ? c.cutL : ''} ${barEnd(p) > days[b] || joinR ? c.cutR : ''}`;
              const name = titleText(ownerTitle(p), p.title);
              return over ? (
                <button
                  key={`${p.id}-${a}-over`}
                  type='button'
                  className={`${cls} ${c.hatch}`}
                  style={{ gridColumn: `${a + 1} / ${b + 2}` }}
                  title={`${name} · 끝일 ${fmtMd(p.endDate)}${p.doneOn ? ` · 완료 ${fmtMd(p.doneOn)}` : ''} · ${sch?.text ?? ''}`}
                  onClick={() => onOpen(p.id)}
                >
                  {/* 원래 막대가 화면 앞이라 안 보이면 빗금 구간에 이름을 단다 */}
                  {i === 0 && <span className={c.bt}>{name}</span>}
                  {barEnd(p) <= days[b] && sch && (
                    <span className={`${c.hatchT} ${c[`hatch${sch.tone}`]}`}>{sch.text}</span>
                  )}
                </button>
              ) : (
                <button
                  key={`${p.id}-${a}`}
                  type='button'
                  className={cls}
                  style={{ gridColumn: `${a + 1} / ${b + 2}` }}
                  title={`${name} · ${fmtMd(p.startDate)} – ${fmtMd(p.endDate)}`}
                  onClick={() => onOpen(p.id)}
                >
                  <span className={c.fill} style={{ width: `${p.progress}%` }} />
                  <PriorityChip priority={p.priority} scheduleItem={p.scheduleItem} team={p.ownerTeam} />
                  <span className={c.bt}>{name}</span>
                  <span className={`${c.bp} ${s.num}`}>
                    {sch?.tone === 'On' && p.endDate <= days[b] ? sch.text : `${p.progress}%`}
                  </span>
                </button>
              );
            });
          })}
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
function WeekView({ view, from, weekends, projects, today, hol, byTeam, onOpen, onGo }: Props) {
  const days = view === 'day' ? [from] : range(from, addDays(from, 6)).filter((d) => weekends || !isWeekend(d));
  const cols = { gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` };
  const first = days[0];
  const last = days[days.length - 1];
  const L = lanes(projects, first, last);
  const teams = byTeam
    ? groupByTeam(
        projects.filter((p) => barEnd(p) >= first && p.startDate <= last),
        (p) => p,
      )
    : [];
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
      <div className={`${c.body} ${teams.length ? c.bodyGrouped : ''}`}>
        <div className={c.cols} style={cols}>
          {days.map((d) => (
            <i key={d} className={`${isOff(d, hol) ? c.off : ''} ${d === today ? c.today : ''}`} />
          ))}
        </div>
        {byTeam ? (
          teams.map((g) => (
            <section key={g.team} className={c.teamBox}>
              <h3 className={c.team}>
                {teamName(g.team)}
                <span className={s.num}>{g.items.length}개</span>
              </h3>
              <Lanes list={lanes(g.items, first, last)} days={days} hol={hol} onOpen={onOpen} />
            </section>
          ))
        ) : (
          <Lanes list={L} days={days} hol={hol} onOpen={onOpen} />
        )}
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
  for (let w = mondayOf(from); w <= last; w = addDays(w, 7)) weeks.push(w);
  const wd = WD.filter((_, i) => weekends || i < 5);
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
        for (let d = mondayOf(first); d <= lastOfMonth(first) || cells.length % 7; d = addDays(d, 1)) cells.push(d);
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
