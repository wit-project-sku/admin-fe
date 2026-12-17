import { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, NotebookPen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRangeTodos, useTimeline, worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import type { ProjectStatus, WnProject, WnTodo } from '../../hooks/worknote-api/worknoteTypes';
import ProjectView from './ProjectView';
import Calendar from './Calendar';
import { useDebounced } from './useDebounced';
import { useHolidayMap } from './useHolidayMap';
import ViewMenu, { type View } from './ViewMenu';
import {
  addDays,
  addMonths,
  firstOfMonth,
  dayLabel,
  firstOfYear,
  lastOfMonth,
  longDate,
  rangeLabel,
  sundayOf,
  todayKst,
} from './worknoteDates';
import { Progress, ProjectTitle, Range } from './worknoteDisplay';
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

/** 프로젝트 탭 — 캘린더(보기: 일·주·월·년, 프로젝트 막대만) + 아래에 그날 적힌 업무. 보기 전용. */
export default function ProjectsTab() {
  const today = todayKst();
  const [view, setView] = useState<View>('week');
  const [weekends, setWeekends] = useState(true);
  const [anchor, setAnchor] = useState(today);
  const [statusIdx, setStatusIdx] = useState(0);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<number | null>(null);
  const dq = useDebounced(q);
  const navigate = useNavigate();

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
  const timeline = useTimeline({ from: qFrom, to: qTo, status: STATUS_TABS[statusIdx].value, q: dq });
  const list = timeline.data ?? [];
  const atToday = from === startOf(view, today);

  // 아래: 그날 적힌 할 일(모든 사람) — 프로젝트별로 묶는다
  const [fday, setFday] = useState(today);
  const feedProjects = useTimeline({ from: fday, to: fday, q: dq });
  const feedTodos = useRangeTodos({ from: fday, to: fday, q: dq });
  const fp = new Map((feedProjects.data ?? []).map((x) => [x.id, x]));
  const groups = [...new Set((feedTodos.data ?? []).map((t) => t.projectId))]
    .map((id) => ({ project: fp.get(id), todos: (feedTodos.data ?? []).filter((t) => t.projectId === id) }))
    .filter((g): g is { project: WnProject; todos: WnTodo[] } => !!g.project)
    .sort((x, y) => Number(y.project.mine) - Number(x.project.mine));
  const todoCount = groups.reduce((n, g) => n + g.todos.length, 0);
  const mineCount = groups.filter((g) => g.project.mine).reduce((n, g) => n + g.todos.length, 0);
  const feedErr = feedProjects.error ?? feedTodos.error;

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

      {timeline.error && <p className={s.errorBox}>{worknoteErrorMessage(timeline.error)}</p>}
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
        <h2 className={p.feedT}>{fday === today ? '오늘' : dayLabel(fday)} 적힌 업무</h2>
        <div className={s.datenav}>
          <button type='button' className={s.iconBtn} onClick={() => setFday(addDays(fday, -1))} title='전날'>
            <ChevronLeft className={s.icon} />
          </button>
          <span className={s.num}>{dayLabel(fday)}</span>
          <button
            type='button'
            className={s.iconBtn}
            onClick={() => setFday(addDays(fday, 1))}
            title='다음 날'
            disabled={fday >= today}
          >
            <ChevronRight className={s.icon} />
          </button>
        </div>
        <span className={s.note}>
          <span className={s.num}>{todoCount}</span>건 · 프로젝트 <span className={s.num}>{groups.length}</span>개 · 내
          업무 <b className={`${s.num} ${p.strong}`}>{mineCount}</b>건
        </span>
      </div>
      {feedErr && <p className={s.errorBox}>{worknoteErrorMessage(feedErr)}</p>}
      <div className={p.feed}>
        {groups.map(({ project, todos }) => (
          <div key={project.id} className={p.fcard}>
            <h3 className={p.fcardH} onClick={() => setSel(project.id)}>
              <ProjectTitle p={project} />
            </h3>
            <div className={p.meta}>
              <Range p={project} /> · <Progress p={project} today={today} />
            </div>
            {todos.map((t) => (
              <div key={t.id} className={`${s.li} ${p.fli} ${t.done ? p.fliDone : ''}`}>
                {t.done && <Check className={s.iconSm} aria-label='완료' />}
                <span className={s.etx}>{t.content}</span>
              </div>
            ))}
            {project.mine && (
              <button
                type='button'
                className={`${s.btn} ${s.ghost} ${p.more}`}
                onClick={() => navigate(`/worknote/record?project=${project.id}`)}
              >
                <NotebookPen className={s.icon} />
                기록 탭에서 열기
              </button>
            )}
          </div>
        ))}
        {!feedTodos.isLoading && groups.length === 0 && <p className={s.note}>이 날 적힌 업무가 없습니다</p>}
      </div>

      {sel != null && (
        <aside className={s.drawer}>
          <ProjectView id={sel} today={today} onClose={() => setSel(null)} />
        </aside>
      )}
    </>
  );
}
