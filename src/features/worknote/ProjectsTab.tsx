import { useState } from 'react';
import { ChevronLeft, ChevronRight, NotebookPen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDayEntries, useTimeline, worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import type { ProjectStatus } from '../../hooks/worknote-api/worknoteTypes';
import ProjectView from './ProjectView';
import Timeline from './Timeline';
import { useDebounced } from './useDebounced';
import { addDays, dayLabel, mondayOf, rangeLabel, todayKst } from './worknoteDates';
import { Progress, ProjectTitle, Range } from './worknoteDisplay';
import p from './ProjectsTab.module.css';
import s from './worknote.module.css';

const WEEKS = [1, 2, 4] as const;
const COL_W: Record<number, number> = { 1: 132, 2: 66, 4: 34 };
const STATUS_TABS: { label: string; value?: ProjectStatus }[] = [
  { label: '진행 중', value: 'IN_PROGRESS' },
  { label: '보류', value: 'ON_HOLD' },
  { label: '완료', value: 'DONE' },
  { label: '전체' },
];

/** 프로젝트 탭 — 기간 타임라인(캘린더처럼 오늘·이전·다음) + 아래에 그날 적힌 업무. 보기 전용. */
export default function ProjectsTab() {
  const navigate = useNavigate();
  const today = todayKst();
  const [weeks, setWeeks] = useState<number>(2);
  const [from, setFrom] = useState(() => mondayOf(today));
  const [statusIdx, setStatusIdx] = useState(0);
  const [q, setQ] = useState('');
  const [fday, setFday] = useState(today);
  const [sel, setSel] = useState<number | null>(null);
  const dq = useDebounced(q);

  const days = weeks * 7;
  const to = addDays(from, days - 1);
  const timeline = useTimeline({ from, to, status: STATUS_TABS[statusIdx].value, q: dq });
  const feed = useDayEntries(fday, dq);
  const list = timeline.data ?? [];
  const groups = feed.data ?? [];
  const entryCount = groups.reduce((n, g) => n + g.entries.length, 0);
  const mineCount = groups.filter((g) => g.project.mine).reduce((n, g) => n + g.entries.length, 0);
  const atToday = today >= from && today <= to && fday === today;

  const goToday = () => {
    setFrom(mondayOf(today));
    setFday(today);
  };
  const moveFeed = (n: number) => {
    const d = addDays(fday, n);
    if (d > today) return;
    setFday(d);
    if (d < from || d > to) setFrom(mondayOf(d));
  };

  return (
    <>
      <div className={s.head}>
        <div className={p.calnav}>
          <button type='button' className={s.btn} onClick={goToday} disabled={atToday}>
            오늘
          </button>
          <button
            type='button'
            className={p.arrow}
            onClick={() => setFrom(addDays(from, -days))}
            title={`이전 ${weeks}주`}
          >
            <ChevronLeft className={s.icon} />
          </button>
          <button
            type='button'
            className={p.arrow}
            onClick={() => setFrom(addDays(from, days))}
            title={`다음 ${weeks}주`}
          >
            <ChevronRight className={s.icon} />
          </button>
          <span className={`${p.lbl} ${s.num}`}>{rangeLabel(from, to)}</span>
        </div>
      </div>

      <div className={s.filters}>
        <div className={s.seg}>
          {WEEKS.map((w) => (
            <button key={w} type='button' className={w === weeks ? s.on : ''} onClick={() => setWeeks(w)}>
              {w}주
            </button>
          ))}
        </div>
        <div className={s.seg}>
          {STATUS_TABS.map((t, i) => (
            <button key={t.label} type='button' className={i === statusIdx ? s.on : ''} onClick={() => setStatusIdx(i)}>
              {t.label}
            </button>
          ))}
        </div>
        <span className={s.note}>
          총 프로젝트 개수 : <b className={`${s.num} ${p.strong}`}>{list.length}</b>
        </span>
        <input
          className={`${s.input} ${p.search}`}
          placeholder='이름 · 프로젝트 · 업무 글 찾기'
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {timeline.error && <p className={s.errorBox}>{worknoteErrorMessage(timeline.error)}</p>}
      <Timeline
        list={list}
        from={from}
        days={days}
        colW={COL_W[weeks]}
        today={today}
        selected={sel}
        onPick={(id) => setSel(sel === id ? null : id)}
      />
      <div className={p.legend}>
        <span>
          <i className={p.lgDot} />
          업무를 적은 날
        </span>
        <span>
          <b className={p.lgMe} />내 프로젝트
        </span>
        <span>
          <b className={p.lgOther} />
          다른 사람 프로젝트
        </span>
        <span>줄을 누르면 오른쪽에 그 프로젝트의 업무가 열립니다</span>
      </div>

      <div className={s.head} style={{ marginBottom: 12 }}>
        <h2 className={p.feedT}>{fday === today ? '오늘' : dayLabel(fday)} 적힌 업무</h2>
        <div className={s.datenav}>
          <button type='button' className={s.iconBtn} onClick={() => moveFeed(-1)} title='전날'>
            <ChevronLeft className={s.icon} />
          </button>
          <span className={s.num}>{dayLabel(fday)}</span>
          <button
            type='button'
            className={s.iconBtn}
            onClick={() => moveFeed(1)}
            title='다음 날'
            disabled={fday >= today}
          >
            <ChevronRight className={s.icon} />
          </button>
        </div>
        <span className={s.note}>
          {dq ? `'${dq}' 찾는 중 · ` : ''}
          <span className={s.num}>{entryCount}</span>건 · 프로젝트 <span className={s.num}>{groups.length}</span>개 · 내
          업무 <b className={`${s.num} ${p.strong}`}>{mineCount}</b>건
        </span>
      </div>
      {feed.error && <p className={s.errorBox}>{worknoteErrorMessage(feed.error)}</p>}
      <div className={p.feed}>
        {groups.map(({ project, entries }) => (
          <div key={project.id} className={p.fcard}>
            <h3 className={p.fcardH} onClick={() => setSel(project.id)}>
              <ProjectTitle p={project} />
            </h3>
            <div className={p.meta}>
              <Range p={project} /> · <Progress p={project} on={today} />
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
        {!feed.isLoading && groups.length === 0 && <p className={s.note}>이 날 적힌 업무가 없습니다</p>}
      </div>

      {sel != null && (
        <aside className={s.drawer}>
          <ProjectView id={sel} today={today} onClose={() => setSel(null)} />
        </aside>
      )}
    </>
  );
}
