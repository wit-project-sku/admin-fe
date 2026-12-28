import { useState } from 'react';
import { ChevronLeft, ChevronRight, NotebookPen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRangeEntries, useTimeline, worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import type { ProjectStatus, WnEntry, WnProject } from '../../hooks/worknote-api/worknoteTypes';
import ProjectView from './ProjectView';
import PendingBar from './PendingBar';
import Calendar from './Calendar';
import { useDebounced } from './useDebounced';
import { useHolidayMap } from './useHolidayMap';
import ViewMenu, { type View } from './ViewMenu';
import TeamMenu from './TeamMenu';
import { groupByTeam, teamName, teamOf, type TeamPick } from './teamGroups';
import {
  addDays,
  addMonths,
  firstOfMonth,
  dayLabel,
  firstOfYear,
  lastOfMonth,
  longDate,
  rangeLabel,
  mondayOf,
  todayKst,
} from './worknoteDates';
import { Progress, ProjectTitle, Range } from './worknoteDisplay';
import p from './ProjectsTab.module.css';
import s from './worknote.module.css';

const STATUS_TABS: { label: string; value?: ProjectStatus }[] = [
  { label: '전체' },
  { label: '진행 중', value: 'IN_PROGRESS' },
  { label: '보류', value: 'ON_HOLD' },
  { label: '완료', value: 'DONE' },
];

const startOf = (v: View, d: string) =>
  v === 'day' ? d : v === 'week' ? mondayOf(d) : v === 'month' ? firstOfMonth(d) : firstOfYear(d);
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
  const [team, setTeam] = useState<TeamPick>({ mode: 'all' });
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
          ? [mondayOf(from), addDays(mondayOf(lastOfMonth(from)), 6)]
          : [from, lastOfMonth(addMonths(from, 11))];
  const hol = useHolidayMap(qFrom, qTo);
  const timeline = useTimeline({ from: qFrom, to: qTo, status: STATUS_TABS[statusIdx].value, q: dq });
  const all = timeline.data ?? [];
  // 팀 = 담당의 소속 팀. 묶기는 일·주 보기에서만(월은 한 주 3줄까지라 묶을 자리가 없다)
  const inTeam = (x: WnProject) => team.mode !== 'team' || teamOf(x) === team.team;
  const list = all.filter(inTeam);
  const canGroup = view === 'day' || view === 'week';
  const grouped = team.mode === 'group' && canGroup;
  const atToday = from === startOf(view, today);

  // 아래: 그날 적힌 업무(모든 사람) — 프로젝트별로 묶는다
  const [fday, setFday] = useState(today);
  const feedProjects = useTimeline({ from: fday, to: fday, q: dq });
  const feedEntries = useRangeEntries({ from: fday, to: fday, q: dq });
  const fp = new Map((feedProjects.data ?? []).map((x) => [x.id, x]));
  const groups = [...new Set((feedEntries.data ?? []).map((t) => t.projectId))]
    .map((id) => ({ project: fp.get(id), entries: (feedEntries.data ?? []).filter((e) => e.projectId === id) }))
    .filter((g): g is { project: WnProject; entries: WnEntry[] } => !!g.project && inTeam(g.project))
    .sort((x, y) => Number(y.project.mine) - Number(x.project.mine));
  const feedGroups = grouped ? groupByTeam(groups, (g) => g.project) : [{ team: null, items: groups }];
  const entryCount = groups.reduce((n, g) => n + g.entries.length, 0);
  const mineCount = groups.filter((g) => g.project.mine).reduce((n, g) => n + g.entries.length, 0);
  const feedErr = feedProjects.error ?? feedEntries.error;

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
      <PendingBar />
      <div className={s.filters}>
        <div className={s.seg}>
          {STATUS_TABS.map((t, i) => (
            <button key={t.label} type='button' className={i === statusIdx ? s.on : ''} onClick={() => setStatusIdx(i)}>
              {t.value && <i className={`${p.sdot} ${p[`sd_${t.value}`]}`} />}
              {t.label}
            </button>
          ))}
        </div>
        <TeamMenu pick={team} projects={all} canGroup={canGroup} onPick={setTeam} />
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
          byTeam={grouped}
          onOpen={(id) => setSel(sel === id ? null : id)}
          onGo={(v, d) => {
            setView(v);
            setAnchor(d);
          }}
        />
      </section>

      <div className={s.head} style={{ marginTop: 32, marginBottom: 12 }}>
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
          <span className={s.num}>{entryCount}</span>건 · 프로젝트 <span className={s.num}>{groups.length}</span>개 · 내
          업무 <b className={`${s.num} ${p.strong}`}>{mineCount}</b>건
        </span>
      </div>
      {feedErr && <p className={s.errorBox}>{worknoteErrorMessage(feedErr)}</p>}
      {feedGroups.map((g) => (
        <section key={g.team ?? 'all'} className={p.feedGroup}>
          {g.team !== null && (
            <h3 className={p.feedTeam}>
              {teamName(g.team)}
              <span className={`${p.tmN} ${s.num}`}>{g.items.reduce((n, x) => n + x.entries.length, 0)}건</span>
            </h3>
          )}
          <div className={p.feed}>
            {g.items.map(({ project, entries }) => (
              <div key={project.id} className={p.fcard}>
                <h3 className={p.fcardH} onClick={() => setSel(project.id)}>
                  <ProjectTitle p={project} />
                </h3>
                <div className={p.meta}>
                  <Range p={project} /> · <Progress p={project} today={today} />
                </div>
                {entries.map((e) => (
                  <div key={e.id} className={s.li}>
                    <span className={s.etx}>{e.content}</span>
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
          </div>
        </section>
      ))}
      {!feedEntries.isLoading && groups.length === 0 && <p className={s.note}>이 날 적힌 업무가 없습니다</p>}

      {sel != null && (
        <aside className={s.drawer}>
          <ProjectView id={sel} today={today} onClose={() => setSel(null)} />
        </aside>
      )}
    </>
  );
}
