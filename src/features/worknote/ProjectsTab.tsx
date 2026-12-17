import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRangeTodos, useTimeline, useUrgent, worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import type { ProjectStatus, WnUrgentRow } from '../../hooks/worknote-api/worknoteTypes';
import ProjectView from './ProjectView';
import Calendar from './Calendar';
import TodoItem from './TodoItem';
import { useDebounced } from './useDebounced';
import { useHolidayMap } from './useHolidayMap';
import ViewMenu, { type View } from './ViewMenu';
import {
  addDays,
  addMonths,
  firstOfMonth,
  firstOfYear,
  lastOfMonth,
  longDate,
  rangeLabel,
  sundayOf,
  todayKst,
} from './worknoteDates';
import { PriorityChip } from './worknoteDisplay';
import { STATUS_LABEL } from './worknoteFormat';
import p from './ProjectsTab.module.css';
import s from './worknote.module.css';

const STATUS_TABS: { label: string; value?: ProjectStatus }[] = [
  { label: '진행 중', value: 'IN_PROGRESS' },
  { label: '보류', value: 'ON_HOLD' },
  { label: '완료', value: 'DONE' },
  { label: '전체' },
];

const startOf = (v: View, d: string) =>
  v === 'day' ? d : v === 'week' ? sundayOf(d) : v === 'month' ? firstOfMonth(d) : firstOfYear(d);
const step = (v: View, d: string, n: number) =>
  v === 'day'
    ? addDays(d, n)
    : v === 'week'
      ? addDays(d, 7 * n)
      : v === 'month'
        ? addMonths(d, n)
        : addMonths(d, 12 * n);

/** 프로젝트 탭 — 캘린더(보기: 일·주·월·년) + 아래에 내 급한 업무. 프로젝트는 보기 전용. */
export default function ProjectsTab() {
  const today = todayKst();
  const [view, setView] = useState<View>('week');
  const [weekends, setWeekends] = useState(true);
  const [anchor, setAnchor] = useState(today);
  const [statusIdx, setStatusIdx] = useState(0);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<number | null>(null);
  const dq = useDebounced(q);

  const from = startOf(view, anchor);
  // 월 보기는 앞뒤 달 날짜가 섞인 주까지 받는다
  const [qFrom, qTo] =
    view === 'day'
      ? [from, from]
      : view === 'week'
        ? [from, addDays(from, 6)]
        : view === 'month'
          ? [sundayOf(from), addDays(sundayOf(lastOfMonth(from)), 6)]
          : [from, lastOfMonth(addMonths(from, 11))];
  const hol = useHolidayMap(qFrom, qTo);
  const filter = { from: qFrom, to: qTo, status: STATUS_TABS[statusIdx].value, q: dq };
  const timeline = useTimeline(filter);
  const todos = useRangeTodos(filter);
  const urgent = useUrgent();
  const list = timeline.data ?? [];
  const atToday = from === startOf(view, today);
  const err = timeline.error ?? todos.error;

  const label =
    view === 'day'
      ? longDate(from)
      : view === 'week'
        ? rangeLabel(from, addDays(from, 6))
        : view === 'month'
          ? `${+from.slice(0, 4)}년 ${+from.slice(5, 7)}월`
          : `${+from.slice(0, 4)}년`;
  const unit = { day: '날', week: '주', month: '달', year: '해' }[view];

  return (
    <>
      <div className={s.filters}>
        <div className={s.seg}>
          {STATUS_TABS.map((t, i) => (
            <button key={t.label} type='button' className={i === statusIdx ? s.on : ''} onClick={() => setStatusIdx(i)}>
              {t.value && <i className={`${p.sdot} ${p[`sd_${t.value}`]}`} />}
              {t.label}
            </button>
          ))}
        </div>
        <span className={s.note}>
          등록된 프로젝트 : <b className={`${s.num} ${p.strong}`}>{list.length}</b>개
        </span>
        <input
          className={`${s.input} ${p.search}`}
          placeholder='이름, 프로젝트명, 할 일 이름으로 검색'
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {err && <p className={s.errorBox}>{worknoteErrorMessage(err)}</p>}
      <section className={p.cal}>
        <div className={p.tool}>
          <button type='button' className={s.btn} onClick={() => setAnchor(today)} disabled={atToday}>
            오늘
          </button>
          <button
            type='button'
            className={p.arrow}
            onClick={() => setAnchor(step(view, from, -1))}
            title={`이전 ${unit}`}
          >
            <ChevronLeft className={s.icon} />
          </button>
          <button
            type='button'
            className={p.arrow}
            onClick={() => setAnchor(step(view, from, 1))}
            title={`다음 ${unit}`}
          >
            <ChevronRight className={s.icon} />
          </button>
          <span className={`${p.lbl} ${s.num}`}>{label}</span>
          <span className={s.spacer} />
          <ViewMenu view={view} weekends={weekends} onView={setView} onWeekends={setWeekends} />
        </div>
        <Calendar
          view={view}
          from={from}
          weekends={weekends}
          projects={list}
          todos={todos.data ?? []}
          today={today}
          hol={hol}
          onOpen={(id) => setSel(sel === id ? null : id)}
          onGo={(v, d) => {
            setView(v);
            setAnchor(d);
          }}
        />
      </section>
      <div className={p.legend}>
        {(['IN_PROGRESS', 'ON_HOLD', 'DONE'] as const).map((st) => (
          <span key={st}>
            <b className={`${p.lgBar} ${p[`lg_${st}`]}`} />
            {STATUS_LABEL[st]}
          </span>
        ))}
        <span>
          <b className={p.lgOff} />
          주말·공휴일
        </span>
      </div>

      <div className={s.head} style={{ marginBottom: 12 }}>
        <h2 className={p.feedT}>급한 업무</h2>
        <span className={s.note}>{longDate(today)}</span>
      </div>
      {urgent.error && <p className={s.errorBox}>{worknoteErrorMessage(urgent.error)}</p>}
      <div className={p.feed}>
        <UrgentGroup title='긴급' tone='urgent' rows={urgent.data?.urgent} today={today} hol={hol} onOpen={setSel} />
        <UrgentGroup
          title='놓친 할 일'
          tone='missed'
          rows={urgent.data?.missed}
          today={today}
          hol={hol}
          onOpen={setSel}
        />
        <UrgentGroup title='오늘 할 일' rows={urgent.data?.todayList} today={today} hol={hol} onOpen={setSel} />
      </div>

      {sel != null && (
        <aside className={s.drawer}>
          <ProjectView id={sel} today={today} onClose={() => setSel(null)} />
        </aside>
      )}
    </>
  );
}

function UrgentGroup({
  title,
  tone,
  rows,
  today,
  hol,
  onOpen,
}: {
  title: string;
  tone?: 'urgent' | 'missed';
  rows?: WnUrgentRow[];
  today: string;
  hol: Map<string, string>;
  onOpen: (id: number) => void;
}) {
  return (
    <section className={`${p.fcard} ${tone ? p[`fc_${tone}`] : ''}`}>
      <h3 className={p.ugH}>
        {title}
        <span className={`${s.num} ${s.note}`}>{rows?.length ?? 0}</span>
      </h3>
      {rows?.length === 0 && <p className={s.note}>없음</p>}
      {rows?.map(({ todo, project }) => (
        <TodoItem
          key={todo.id}
          todo={todo}
          project={project}
          today={today}
          hol={hol}
          showDate={tone !== 'missed' && todo.date !== today}
          label={
            <button type='button' className={p.ugProj} onClick={() => onOpen(project.id)}>
              <PriorityChip priority={project.priority} />
              <span className={s.ptitle}>{project.title}</span>
            </button>
          }
        />
      ))}
    </section>
  );
}
