import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Lock, Pencil, Plus } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useGetMe } from '../../hooks/auth-api/useGetMe';
import {
  useMoveTodo,
  useMyProjects,
  useProjectDetail,
  useSetProgress,
  worknoteErrorMessage,
} from '../../hooks/worknote-api/useWorknote';
import type { ProjectStatus, WnProject, WnTodo } from '../../hooks/worknote-api/worknoteTypes';
import ProjectFormModal from './ProjectFormModal';
import StatusButtons from './StatusButtons';
import TodoItem from './TodoItem';
import TodoWriter from './TodoWriter';
import { useDebounced } from './useDebounced';
import { useHolidayMap } from './useHolidayMap';
import { dayLabel, fmtMd, isOff, todayKst } from './worknoteDates';
import { Progress, ProgressBar, ProjectTitle, Range } from './worknoteDisplay';
import { groupByDate, STATUS_LABEL } from './worknoteFormat';
import r from './RecordTab.module.css';
import s from './worknote.module.css';

type FormState = { mode: 'new' } | { mode: 'edit'; id: number } | null;
const ORDER: ProjectStatus[] = ['IN_PROGRESS', 'ON_HOLD', 'DONE'];
const PRO = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
const STEPS = Array.from({ length: 11 }, (_, i) => i * 10);

/** 진행률 직접 입력 — 할 일과 무관하게 담당자가 판단해 10% 단위로 고친다 */
function ProgressPicker({ id, value }: { id: number; value: number }) {
  const set = useSetProgress();
  const [err, setErr] = useState('');
  return (
    <label className={r.pgPick}>
      <span>진행률 바꾸기</span>
      <select
        className={`${s.input} ${s.num}`}
        value={value}
        disabled={set.isPending}
        onChange={async (e) => {
          try {
            await set.mutateAsync({ id, progress: Number(e.target.value) });
            setErr('');
          } catch (x) {
            setErr(worknoteErrorMessage(x));
          }
        }}
      >
        {STEPS.map((n) => (
          <option key={n} value={n}>
            {n}%
          </option>
        ))}
      </select>
      {err && <span className={s.fErr}>{err}</span>}
    </label>
  );
}

/** 기록 탭 — 내 프로젝트만. 프로젝트 만들기·수정·상태, 할 일 적기·체크·옮기기는 이 탭에서 한다. */
export default function RecordTab() {
  const today = todayKst();
  const { data: me } = useGetMe();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<number | null>(() => Number(params.get('project')) || null);
  const [form, setForm] = useState<FormState>(null);
  const [wday, setWday] = useState(today);
  const [showPast, setShowPast] = useState(false);
  const dq = useDebounced(q);

  const mine = useMyProjects(dq);
  const all = useMemo(() => mine.data ?? [], [mine.data]);
  const groups = ORDER.map((st) => ({
    st,
    list: all
      .filter((x) => x.status === st)
      .sort((a, b) => PRO[a.priority] - PRO[b.priority] || (a.endDate < b.endDate ? -1 : 1)),
  }));

  // 고른 프로젝트가 목록에 없으면 진행 중 첫 번째로
  useEffect(() => {
    if (!mine.data) return;
    if (sel != null && all.some((p) => p.id === sel)) return;
    setSel(groups[0].list[0]?.id ?? all[0]?.id ?? null);
  }, [mine.data, all, sel, groups]);

  useEffect(() => {
    if (params.has('project')) setParams({}, { replace: true });
  }, [params, setParams]);

  const detail = useProjectDetail(sel);
  const p = detail.data?.project;
  const todos = detail.data?.todos ?? [];
  const hol = useHolidayMap(p?.startDate ?? today, p?.endDate ?? today);
  const left = todos.filter((t) => !t.done).length;

  const item = (x: WnProject) => (
    <div
      key={x.id}
      role='button'
      tabIndex={0}
      className={`${r.item} ${x.id === sel ? r.itemOn : ''}`}
      onClick={() => setSel(x.id)}
      onKeyDown={(e) => e.key === 'Enter' && setSel(x.id)}
    >
      <div className={r.itemT}>
        <ProjectTitle p={x} />
      </div>
      <div className={r.itemM}>
        <Range p={x} />
        <ProgressBar p={x} today={today} />
        <Progress p={x} today={today} />
        <span className={`${r.cnt} ${s.num}`}>
          {x.missedCount > 0 && <span className={s.missTag}>놓침 {x.missedCount}</span>}
          {x.status === 'IN_PROGRESS' && x.todayTotal > 0 && (
            <span title='오늘 할 일'>
              오늘 {x.todayDone}/{x.todayTotal}
            </span>
          )}
        </span>
      </div>
    </div>
  );

  const editTarget = form?.mode === 'edit' ? all.find((x) => x.id === form.id) : undefined;

  return (
    <div className={r.rec}>
      <section className={r.list}>
        <div className={r.listH}>
          <div className={r.r1}>
            <h1>기록</h1>
          </div>
          <div className={r.r2}>
            <input
              className={s.input}
              placeholder='내 프로젝트 찾기'
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <button type='button' className={`${s.btn} ${s.primary}`} onClick={() => setForm({ mode: 'new' })}>
              <Plus className={s.icon} />새 프로젝트
            </button>
          </div>
        </div>
        <div className={r.scroll}>
          {mine.error && (
            <p className={s.errorBox} style={{ margin: 16 }}>
              {worknoteErrorMessage(mine.error)}
            </p>
          )}
          {groups.map(({ st, list }) =>
            list.length === 0 && st !== 'IN_PROGRESS' ? null : (
              <div key={st}>
                <div className={r.grp}>
                  <i className={`${r.gdot} ${r[`gd_${st}`]}`} />
                  {STATUS_LABEL[st]} · <span className={s.num}>{list.length}</span>
                </div>
                {list.map(item)}
                {!mine.isLoading && list.length === 0 && <p className={`${s.note} ${r.pad}`}>없음</p>}
              </div>
            ),
          )}
        </div>
      </section>

      <section className={r.detail}>
        <div className={r.detailIn}>
          {!p && !detail.isLoading && <p className={s.note}>프로젝트를 고르거나 새로 만드세요</p>}
          {detail.error && <p className={s.errorBox}>{worknoteErrorMessage(detail.error)}</p>}
          {p && (
            <>
              <div className={r.dTop}>
                <StatusButtons key={p.id} p={p} left={left} />
                <span className={s.spacer} />
                <button
                  type='button'
                  className={s.iconBtn}
                  onClick={() => setForm({ mode: 'edit', id: p.id })}
                  title='프로젝트 수정'
                >
                  <Pencil className={s.icon} />
                </button>
              </div>
              <h2 className={r.h2}>
                <ProjectTitle p={p} withDuration={false} />
              </h2>
              <div className={r.stats}>
                <div className={r.stat}>
                  <span className={r.statL}>진행률</span>
                  <span className={s.pctRow}>
                    <Progress p={p} today={today} big />
                    <ProgressBar p={p} today={today} w={120} />
                  </span>
                  <span className={`${s.note} ${s.num}`}>
                    일정 경과 {p.schedule}%{p.progressUpdatedOn && ` · ${fmtMd(p.progressUpdatedOn)} 갱신`}
                  </span>
                  {p.mine && p.status !== 'DONE' && <ProgressPicker id={p.id} value={p.progress} />}
                </div>
                <div className={r.stat}>
                  <span className={r.statL}>남은 업무일</span>
                  <b className={s.num}>{p.status === 'DONE' ? '–' : `${p.remainingBusinessDays}일`}</b>
                  <span className={`${s.note} ${s.num}`}>
                    <Range p={p} /> · 업무일 {p.businessDays}일
                  </span>
                </div>
                <div className={r.stat}>
                  <span className={r.statL}>오늘 할 일</span>
                  <b className={s.num}>
                    {p.todayDone}/{p.todayTotal}
                  </b>
                  <span className={`${s.note} ${s.num}`}>
                    {p.missedCount > 0 ? <span className={s.missTag}>놓침 {p.missedCount}</span> : '놓침 없음'}
                  </span>
                </div>
              </div>
              {p.status === 'IN_PROGRESS' ? (
                <TodoWriter p={p} today={today} hol={hol} day={wday} onDayChange={setWday} />
              ) : (
                <div className={r.locked}>
                  <Lock className={s.icon} />
                  {STATUS_LABEL[p.status]}
                </div>
              )}
              <Checklist
                p={p}
                todos={todos}
                today={today}
                hol={hol}
                showPast={showPast}
                onTogglePast={() => setShowPast(!showPast)}
              />
            </>
          )}
        </div>
      </section>

      {form && (
        <ProjectFormModal
          key={form.mode === 'edit' ? form.id : 'new'}
          project={form.mode === 'edit' ? (editTarget ?? (p?.id === form.id ? p : undefined)) : undefined}
          todoCount={form.mode === 'edit' && p?.id === form.id ? todos.length : undefined}
          myName={me?.name || me?.username || ''}
          today={today}
          onClose={() => setForm(null)}
          onSaved={(id) => setSel(id)}
        />
      )}
    </div>
  );
}

/** 할 일 목록 — 놓친 할 일 → 오늘부터 날짜순 → 지난 할 일(접힘). 날짜 칸에 끌어다 놓으면 옮긴다. */
function Checklist({
  p,
  todos,
  today,
  hol,
  showPast,
  onTogglePast,
}: {
  p: WnProject;
  todos: WnTodo[];
  today: string;
  hol: Map<string, string>;
  showPast: boolean;
  onTogglePast: () => void;
}) {
  const move = useMoveTodo();
  const [over, setOver] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const missed = todos.filter((t) => t.missed);
  const coming = groupByDate(todos.filter((t) => t.date >= today)).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const past = todos.filter((t) => t.date < today && !t.missed);
  const canDrop = (d: string) => p.mine && p.status === 'IN_PROGRESS' && d >= today && !isOff(d, hol);
  const row = (t: WnTodo) => <TodoItem key={t.id} todo={t} project={p} today={today} hol={hol} editable />;

  return (
    <>
      {err && <p className={s.errorBox}>{err}</p>}
      {missed.length > 0 && (
        <div className={`${r.day} ${r.dayMissed}`}>
          <span className={`${r.dl} ${s.missTag}`}>놓침 {missed.length}</span>
          <div>{missed.map(row)}</div>
        </div>
      )}
      {coming.map(([d, list]) => (
        <div
          key={d}
          className={`${r.day} ${over === d ? r.dayOver : ''}`}
          onDragOver={(e) => {
            if (!canDrop(d) || !e.dataTransfer.types.includes('text/wn-todo')) return;
            e.preventDefault();
            setOver(d);
          }}
          onDragLeave={() => setOver(null)}
          onDrop={async (e) => {
            setOver(null);
            const id = Number(e.dataTransfer.getData('text/wn-todo'));
            if (!id || list.some((t) => t.id === id)) return;
            try {
              await move.mutateAsync({ id, date: d });
              setErr('');
            } catch (x) {
              setErr(worknoteErrorMessage(x));
            }
          }}
        >
          <span className={`${r.dl} ${s.num} ${d === today ? r.dlToday : ''}`}>
            {d === today ? `오늘 ${dayLabel(d).split(' ')[1]}` : dayLabel(d)}
          </span>
          <div>{list.map(row)}</div>
        </div>
      ))}
      {coming.length === 0 && missed.length === 0 && <p className={`${s.note} ${r.empty}`}>예정된 할 일이 없습니다</p>}
      {past.length > 0 && (
        <>
          <button type='button' className={r.pastBtn} onClick={onTogglePast} aria-expanded={showPast}>
            {showPast ? <ChevronDown className={s.icon} /> : <ChevronRight className={s.icon} />}
            지난 할 일 <span className={s.num}>{past.length}</span>
          </button>
          {showPast &&
            groupByDate(past)
              .sort((a, b) => (a[0] < b[0] ? 1 : -1))
              .map(([d, list]) => (
                <div key={d} className={r.day}>
                  <span className={`${r.dl} ${s.num}`}>{dayLabel(d)}</span>
                  <div>{list.map(row)}</div>
                </div>
              ))}
        </>
      )}
    </>
  );
}
