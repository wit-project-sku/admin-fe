import { useState } from 'react';
import { SquareArrowOutUpRight } from 'lucide-react';
import { useCheckTodo, worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import type { WnProject, WnTodo } from '../../hooks/worknote-api/worknoteTypes';
import { Weight } from './TodoItem';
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
} from './worknoteDates';
import { PriorityChip, StatusChip } from './worknoteDisplay';
import c from './Calendar.module.css';
import s from './worknote.module.css';

type Props = {
  view: View;
  /** 보기의 첫날(일=그날, 주=일요일, 월=1일, 년=1월 1일) */
  from: string;
  weekends: boolean;
  projects: WnProject[];
  todos: WnTodo[];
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

/** 기간이 겹치지 않는 프로젝트끼리 한 줄에 — 구글 캘린더의 종일 일정처럼 */
function lanes(list: WnProject[], a: string, b: string) {
  const out: WnProject[][] = [];
  list
    .filter((p) => p.endDate >= a && p.startDate <= b)
    .sort((x, y) => PRO[x.priority] - PRO[y.priority] || x.startDate.localeCompare(y.startDate))
    .forEach((p) => {
      let li = out.findIndex((l) => l.every((q) => q.endDate < p.startDate || q.startDate > p.endDate));
      if (li < 0) li = out.push([]) - 1;
      out[li].push(p);
    });
  return out;
}

export default function Calendar(props: Props) {
  const { view } = props;
  if (view === 'day') return <DayView {...props} />;
  if (view === 'month') return <MonthView {...props} />;
  if (view === 'year') return <YearView {...props} />;
  return <WeekView {...props} />;
}

function Bar({ p, days, onOpen }: { p: WnProject; days: string[]; onOpen: (id: number) => void }) {
  const n = days.length;
  const a = days[0];
  const b = days[n - 1];
  const si = Math.max(
    0,
    days.findIndex((d) => d >= p.startDate),
  );
  let ei = n - 1;
  while (ei > 0 && days[ei] > p.endDate) ei--;
  if (ei < si) return null; // 주말을 숨겨 보이는 날이 없다
  const short = ei - si < 1;
  return (
    <button
      type='button'
      className={`${c.bar} ${c[`st_${p.status}`]} ${p.startDate < a ? c.cutL : ''} ${p.endDate > b ? c.cutR : ''}`}
      style={{ left: `calc(${(si / n) * 100}% + 3px)`, width: `calc(${((ei - si + 1) / n) * 100}% - 6px)` }}
      title={`${p.ownerName ?? '알 수 없음'} · ${p.title}`}
      onClick={() => onOpen(p.id)}
    >
      <span className={c.fill} style={{ width: `${p.progress ?? 0}%` }} />
      {p.priority !== 'MEDIUM' && <PriorityChip priority={p.priority} />}
      <span className={c.bt}>{p.title}</span>
      {!short && <span className={c.own}>{p.ownerName ?? '알 수 없음'}</span>}
      <span className={`${c.bp} ${s.num}`}>{p.progress == null ? '–' : `${p.progress}%`}</span>
    </button>
  );
}

/** 칸 안의 할 일 — 내 진행 중 프로젝트만 체크할 수 있다 */
function CalTodo({ t, p, today, row }: { t: WnTodo; p?: WnProject; today: string; row?: boolean }) {
  const check = useCheckTodo();
  const [opt, setOpt] = useState<boolean | null>(null);
  const [err, setErr] = useState('');
  const open = !!p && p.mine && p.status === 'IN_PROGRESS';
  const done = opt ?? t.done;
  return (
    <div
      className={`${c.todo} ${row ? c.todoRow : ''} ${done ? c.done : ''} ${t.missed ? c.miss : ''}`}
      title={err || undefined}
    >
      <div className={c.tr}>
        <input
          type='checkbox'
          className={s.chk}
          checked={done}
          disabled={!open || check.isPending}
          aria-label={t.content}
          onChange={(e) => {
            const v = e.target.checked;
            setOpt(v);
            check
              .mutateAsync({ id: t.id, done: v })
              .then(() => setErr(''))
              .catch((x) => setErr(worknoteErrorMessage(x)))
              .finally(() => setOpt(null));
          }}
        />
        <span className={c.tx}>{t.content}</span>
        {row && <Weight n={t.weight} />}
      </div>
      {!row && (
        <div className={c.meta}>
          <span className={c.pj}>{p ? `${p.ownerName ?? '알 수 없음'} · ${p.title}` : ''}</span>
          <Weight n={t.weight} />
        </div>
      )}
      {t.missed && t.date < today && <span className={c.missTag}>놓침</span>}
      {t.late && t.doneOn && <span className={c.late}>늦게 완료 {fmtMd(t.doneOn)}</span>}
      {err && <span className={s.fErr}>{err}</span>}
    </div>
  );
}

function WeekView({ from, weekends, projects, todos, today, hol, onOpen, onGo }: Props) {
  const days = range(from, addDays(from, 6)).filter((d) => weekends || !isWeekend(d));
  const cols = { gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` };
  const byId = new Map(projects.map((p) => [p.id, p]));
  const L = lanes(projects, days[0], days[days.length - 1]);
  return (
    <div className={c.wk}>
      <div className={c.hd} style={cols}>
        {days.map((d) => (
          <button
            key={d}
            type='button'
            className={`${d === today ? c.today : ''} ${isOff(d, hol) ? c.off : ''}`}
            onClick={() => onGo('day', d)}
            title={`${fmtMd(d)} 하루 보기`}
          >
            <span>{dow(d)}</span>
            <b className={s.num}>{+d.slice(8)}</b>
            <small>{hol.get(d) ?? ''}</small>
          </button>
        ))}
      </div>
      <div className={c.allday}>
        <div className={c.cols} style={cols}>
          {days.map((d) => (
            <i key={d} className={isOff(d, hol) ? c.off : ''} />
          ))}
        </div>
        {L.map((l, i) => (
          <div key={i} className={c.lane}>
            {l.map((p) => (
              <Bar key={p.id} p={p} days={days} onOpen={onOpen} />
            ))}
          </div>
        ))}
        {L.length === 0 && <div className={c.empty}>이 주에 걸친 프로젝트가 없습니다</div>}
      </div>
      <div className={c.days} style={cols}>
        {days.map((d) => {
          const ts = todos.filter((t) => t.date === d);
          return (
            <div key={d} className={`${isOff(d, hol) ? c.off : ''} ${d === today ? c.today : ''}`}>
              {isOff(d, hol) && ts.length === 0 && <span className={c.offtag}>{hol.get(d) ?? '주말'}</span>}
              {ts.map((t) => (
                <CalTodo key={t.id} t={t} p={byId.get(t.projectId)} today={today} />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DayView({ from: d, projects, todos, today, hol, onOpen }: Props) {
  const ts = todos.filter((t) => t.date === d);
  const groups = projects
    .filter((p) => (p.startDate <= d && p.endDate >= d) || ts.some((t) => t.projectId === p.id))
    .sort((x, y) => PRO[x.priority] - PRO[y.priority]);
  return (
    <div className={c.dayv}>
      {isOff(d, hol) && <p className={s.note}>{hol.get(d) ?? '주말'}</p>}
      {groups.length === 0 && <p className={s.note}>이날 걸친 프로젝트가 없습니다</p>}
      {groups.map((p) => {
        const list = ts.filter((t) => t.projectId === p.id);
        return (
          <section key={p.id} className={c.pgrp}>
            <header className={c.gh}>
              <PriorityChip priority={p.priority} />
              <b>{p.title}</b>
              <span className={s.note}>{p.ownerName ?? '알 수 없음'}</span>
              <StatusChip status={p.status} />
              <span className={`${s.num} ${c.gp}`}>{p.progress == null ? '–' : `${p.progress}%`}</span>
              <button type='button' className={s.iconBtn} title='프로젝트 열기' onClick={() => onOpen(p.id)}>
                <SquareArrowOutUpRight className={s.iconSm} />
              </button>
            </header>
            <div className={c.gl}>
              {list.length === 0 && <span className={s.note}>이날 적은 할 일 없음</span>}
              {list.map((t) => (
                <CalTodo key={t.id} t={t} p={p} today={today} row />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

const MAX_LANES = 3;

function MonthView({ from, weekends, projects, todos, today, hol, onOpen, onGo }: Props) {
  const m = from.slice(0, 7);
  const last = lastOfMonth(from);
  const weeks: string[] = [];
  for (let w = sundayOf(from); w <= last; w = addDays(w, 7)) weeks.push(w);
  const wd = WD.filter((_, i) => weekends || (i !== 0 && i !== 6));
  const cols = { gridTemplateColumns: `repeat(${wd.length}, minmax(0, 1fr))` };
  return (
    <div className={c.mon}>
      <div className={c.mhd} style={cols}>
        {wd.map((w) => (
          <div key={w}>{w}</div>
        ))}
      </div>
      {weeks.map((w) => {
        const days = range(w, addDays(w, 6)).filter((d) => weekends || !isWeekend(d));
        const L = lanes(projects, days[0], days[days.length - 1]);
        const more = L.length - MAX_LANES;
        return (
          <div key={w} className={c.mrow} style={cols}>
            {days.map((d) => {
              const ts = todos.filter((t) => t.date === d);
              const dn = ts.filter((t) => t.done).length;
              const ms = ts.some((t) => t.missed);
              return (
                <button
                  key={d}
                  type='button'
                  className={`${c.mcell} ${d.slice(0, 7) !== m ? c.out : ''} ${isOff(d, hol) ? c.off : ''} ${d === today ? c.today : ''}`}
                  onClick={() => onGo('day', d)}
                >
                  <span className={c.dn}>
                    <b className={s.num}>{+d.slice(8)}</b>
                    <small>{hol.get(d) ?? ''}</small>
                  </span>
                  {ts.length > 0 && (
                    <span
                      className={`${c.mn} ${s.num} ${ms ? c.mnMiss : ''}`}
                      title={ms ? '놓친 할 일 있음' : '완료 / 할 일'}
                    >
                      {dn}/{ts.length}
                    </span>
                  )}
                </button>
              );
            })}
            <div className={c.mbars}>
              {L.slice(0, MAX_LANES).map((l, i) => (
                <div key={i} className={c.lane}>
                  {l.map((p) => (
                    <Bar key={p.id} p={p} days={days} onOpen={onOpen} />
                  ))}
                </div>
              ))}
              {more > 0 && (
                <button type='button' className={c.more} onClick={() => onGo('week', w)}>
                  +{more}줄 더
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function YearView({ from, todos, today, hol, onGo }: Props) {
  const has = new Set(todos.map((t) => t.date));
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
                    className={`${c.d} ${inM ? '' : c.out} ${isWeekend(d) ? c.we : ''} ${inM && hol.has(d) ? c.hol : ''} ${d === today ? c.dToday : ''} ${inM && has.has(d) ? c.has : ''}`}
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
