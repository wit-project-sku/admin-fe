import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Lock, Pencil, Plus } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useGetMe } from '../../hooks/auth-api/useGetMe';
import { useMyProjects, useProjectDetail, worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import type { WnMyProject } from '../../hooks/worknote-api/worknoteTypes';
import EntryItem from './EntryItem';
import EntryWriter from './EntryWriter';
import ProjectFormModal from './ProjectFormModal';
import { groupByDate } from './worknoteFormat';
import { useDebounced } from './useDebounced';
import { addDays, dayLabel, daysBetween, todayKst } from './worknoteDates';
import { Progress, ProjectTitle, Range, StatusChip } from './worknoteDisplay';
import { STATUS_LABEL } from './worknoteFormat';
import r from './RecordTab.module.css';
import s from './worknote.module.css';

type FormState = { mode: 'new' } | { mode: 'edit'; id: number } | null;

/** 기록 탭 — 내 프로젝트만. 프로젝트 만들기·고치기, 업무 적기·고치기는 이 탭에서만 한다. */
export default function RecordTab() {
  const today = todayKst();
  const { data: me } = useGetMe();
  const [params, setParams] = useSearchParams();
  const [rday, setRday] = useState(today);
  const [wday, setWday] = useState(today);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<number | null>(() => Number(params.get('project')) || null);
  const [form, setForm] = useState<FormState>(null);
  const dq = useDebounced(q);

  const mine = useMyProjects(rday, dq);
  const all = useMemo(() => mine.data ?? [], [mine.data]);
  const on = all.filter((p) => p.status === 'IN_PROGRESS' && p.startDate <= rday && p.endDate >= rday);
  const rest = all.filter((p) => !on.includes(p)).sort((a, b) => (a.startDate < b.startDate ? 1 : -1));

  // 고른 프로젝트가 목록에 없으면(찾기·날짜 이동) 진행 중 첫 번째로
  useEffect(() => {
    if (!mine.data) return;
    if (sel != null && all.some((p) => p.id === sel)) return;
    const first = all.find((p) => p.status === 'IN_PROGRESS' && p.startDate <= rday && p.endDate >= rday) ?? all[0];
    setSel(first?.id ?? null);
  }, [mine.data, all, sel, rday]);

  useEffect(() => {
    if (params.has('project')) setParams({}, { replace: true });
  }, [params, setParams]);

  const detail = useProjectDetail(sel, rday);
  const p = detail.data?.project;
  const open = p?.status === 'IN_PROGRESS';
  const entries = detail.data?.entries ?? [];
  const days = groupByDate(entries);
  if (open && !days.some(([d]) => d === wday)) {
    days.push([wday, []]);
    days.sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }

  const moveDay = (n: number) => {
    const d = addDays(rday, n);
    setRday(d);
    // 적을 날은 오늘~6일 전만 고를 수 있다
    setWday(d <= today && daysBetween(d, today) <= 6 ? d : today);
  };
  const pick = (id: number) => {
    setSel(id);
    setWday(rday <= today && daysBetween(rday, today) <= 6 ? rday : today);
  };

  const item = (x: WnMyProject) => (
    <div
      key={x.id}
      role='button'
      tabIndex={0}
      className={`${r.item} ${x.id === sel ? r.itemOn : ''}`}
      onClick={() => pick(x.id)}
      onKeyDown={(e) => e.key === 'Enter' && pick(x.id)}
    >
      <div className={r.itemT}>
        <ProjectTitle p={x} />
        <StatusChip status={x.status} />
      </div>
      <div className={r.itemM}>
        <Range p={x} />
        <Progress p={x} on={rday} />
        <span className={`${r.cnt} ${s.num}`}>
          {x.entryCountOnDate ? `${dayLabel(rday).split(' ')[0]} ${x.entryCountOnDate}건` : '—'}
        </span>
      </div>
      <button
        type='button'
        className={r.pe}
        title='프로젝트 고치기'
        onClick={(e) => {
          e.stopPropagation();
          setForm({ mode: 'edit', id: x.id });
        }}
      >
        <Pencil className={s.iconSm} />
      </button>
    </div>
  );

  const editTarget = form?.mode === 'edit' ? all.find((x) => x.id === form.id) : undefined;

  return (
    <div className={r.rec}>
      <section className={r.list}>
        <div className={r.listH}>
          <div className={r.r1}>
            <h1>기록</h1>
            <div className={s.datenav}>
              <button type='button' className={s.iconBtn} onClick={() => moveDay(-1)} title='전날'>
                <ChevronLeft className={s.icon} />
              </button>
              <span className={s.num}>{dayLabel(rday)}</span>
              <button type='button' className={s.iconBtn} onClick={() => moveDay(1)} title='다음 날'>
                <ChevronRight className={s.icon} />
              </button>
            </div>
          </div>
          {rday !== today && (
            <button
              type='button'
              className={s.btn}
              onClick={() => {
                setRday(today);
                setWday(today);
              }}
            >
              오늘로
            </button>
          )}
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
          <div className={r.grp}>
            {rday === today ? '오늘' : dayLabel(rday)} 진행 중 · <span className={s.num}>{on.length}</span>
          </div>
          {on.map(item)}
          {!mine.isLoading && on.length === 0 && (
            <p className={`${s.note} ${r.pad}`}>이 날 진행 중인 내 프로젝트가 없습니다</p>
          )}
          <div className={r.grp}>
            그 밖의 내 프로젝트 · <span className={s.num}>{rest.length}</span>{' '}
            <span className={r.faint}>— 보류 · 완료 · 기간 밖</span>
          </div>
          {rest.map(item)}
        </div>
      </section>

      <section className={r.detail}>
        <div className={r.detailIn}>
          {!p && !detail.isLoading && <p className={s.note}>왼쪽에서 프로젝트를 고르거나 새 프로젝트를 만드세요</p>}
          {detail.error && <p className={s.errorBox}>{worknoteErrorMessage(detail.error)}</p>}
          {p && (
            <>
              <div className={r.dTop}>
                <span>{STATUS_LABEL[p.status]}</span>
                <span className={s.spacer} />
                <button type='button' className={s.btn} onClick={() => setForm({ mode: 'edit', id: p.id })}>
                  <Pencil className={s.icon} />
                  프로젝트 고치기
                </button>
              </div>
              <h2 className={r.h2}>
                <ProjectTitle p={p} />
              </h2>
              <div className={r.stats}>
                <div className={r.stat}>
                  <span className={r.statL}>
                    진행도 · <Range p={p} />
                  </span>
                  <Progress p={p} on={rday} bare big />
                </div>
                <div className={r.stat}>
                  <span className={r.statL}>최근 7일 중 적은 날</span>
                  <b className={s.num}>{detail.data?.wroteDays7}일</b>
                </div>
                <div className={r.stat}>
                  <span className={r.statL}>적은 업무</span>
                  <b className={s.num}>{detail.data?.entryCount}건</b>
                </div>
              </div>
              {open ? (
                <EntryWriter projectId={p.id} today={today} day={wday} onDayChange={setWday} />
              ) : (
                <div className={r.locked}>
                  <Lock className={s.icon} />
                  <span>
                    {STATUS_LABEL[p.status]} 상태라 업무를 적을 수 없습니다. 다시 적으려면 상태를 진행 중으로 바꾸세요
                  </span>
                  <span className={s.spacer} />
                  <button type='button' className={s.btn} onClick={() => setForm({ mode: 'edit', id: p.id })}>
                    상태 바꾸기
                  </button>
                </div>
              )}
              {days.map(([d, list]) => (
                <div key={d} className={r.day}>
                  <span className={`${r.dl} ${s.num} ${d === today ? r.dlToday : ''}`}>{dayLabel(d)}</span>
                  <div>
                    {list.length ? (
                      list.map((e) => <EntryItem key={e.id} entry={e} />)
                    ) : (
                      <span className={s.note}>아직 없습니다</span>
                    )}
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </section>

      {form && (
        <ProjectFormModal
          key={form.mode === 'edit' ? form.id : 'new'}
          project={form.mode === 'edit' ? (editTarget ?? (p?.id === form.id ? p : undefined)) : undefined}
          entryCount={form.mode === 'edit' && p?.id === form.id ? detail.data?.entryCount : undefined}
          myName={me?.name || me?.username || ''}
          today={today}
          onClose={() => setForm(null)}
          onSaved={(id) => setSel(id)}
        />
      )}
    </div>
  );
}
