import { useEffect, useMemo, useState } from 'react';
import { Clock, Lock, Pencil, Plus } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useGetMe } from '../../hooks/auth-api/useGetMe';
import {
  useMyProjects,
  useProjectDetail,
  useSetProgress,
  worknoteErrorMessage,
} from '../../hooks/worknote-api/useWorknote';
import type { ProjectStatus, WnProject } from '../../hooks/worknote-api/worknoteTypes';
import ProjectFormModal from './ProjectFormModal';
import StatusButtons from './StatusButtons';
import EntryItem from './EntryItem';
import EntryWriter from './EntryWriter';
import { useDebounced } from './useDebounced';
import { useHolidayMap } from './useHolidayMap';
import { dayLabel, fmtMd, todayKst } from './worknoteDates';
import { Progress, ProgressBar, ProjectTitle, Range } from './worknoteDisplay';
import { groupByDate, STATUS_LABEL } from './worknoteFormat';
import r from './RecordTab.module.css';
import s from './worknote.module.css';

type FormState = { mode: 'new' } | { mode: 'edit'; id: number } | null;
const ORDER: ProjectStatus[] = ['IN_PROGRESS', 'ON_HOLD', 'DONE'];
const approved = (x: WnProject) => x.approval === 'APPROVED';
const PRO = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
const STEPS = Array.from({ length: 11 }, (_, i) => i * 10);

/** 진행률 직접 입력 — 업무 기록과 무관하게 담당자가 판단해 10% 단위로 고친다 */
function ProgressPicker({ id, value }: { id: number; value: number }) {
  const set = useSetProgress();
  const [err, setErr] = useState('');
  return (
    <label className={r.pgPick}>
      <span>진행률</span>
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

/** 기록 탭 — 내 프로젝트만. 프로젝트 만들기·수정·상태·진행률, 그날 한 일 적기는 이 탭에서 한다. */
export default function RecordTab() {
  const today = todayKst();
  const { data: me } = useGetMe();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<number | null>(() => Number(params.get('project')) || null);
  const [form, setForm] = useState<FormState>(null);
  const [wday, setWday] = useState(today);
  const dq = useDebounced(q);

  const mine = useMyProjects(dq);
  const all = useMemo(() => mine.data ?? [], [mine.data]);
  // 승인 전(대기·거절)은 맨 위에 따로 모은다
  const waiting = all.filter((x) => !approved(x));
  const groups = ORDER.map((st) => ({
    st,
    list: all
      .filter((x) => approved(x) && x.status === st)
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
  const entries = detail.data?.entries ?? [];
  const hol = useHolidayMap(p?.startDate ?? today, p?.endDate ?? today);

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
        <span className={`${r.cnt} ${s.num}`} title='마지막 기록'>
          {x.lastEntryOn ? (x.lastEntryOn === today ? '오늘 기록' : `${fmtMd(x.lastEntryOn)} 기록`) : '기록 없음'}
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
          {waiting.length > 0 && (
            <div>
              <div className={r.grp}>
                <Clock className={s.iconSm} />
                승인 전 · <span className={s.num}>{waiting.length}</span>
              </div>
              {waiting.map(item)}
            </div>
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
                {approved(p) && <StatusButtons key={p.id} p={p} />}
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
                    {p.progressUpdatedOn ? `${fmtMd(p.progressUpdatedOn)} 갱신` : '아직 입력 안 함'}
                  </span>
                  {p.mine && approved(p) && p.status !== 'DONE' && <ProgressPicker id={p.id} value={p.progress} />}
                </div>
                <div className={r.stat}>
                  {/* 지연·조기 완료는 제목 옆 라벨로 보인다 — 여기엔 날짜만 */}
                  <span className={r.statL}>
                    {p.status === 'DONE' ? '완료' : p.delayDays > 0 || p.status === 'ON_HOLD' ? '끝일' : '남은 업무일'}
                  </span>
                  <b className={s.num}>
                    {p.status === 'DONE'
                      ? p.doneOn
                        ? fmtMd(p.doneOn)
                        : '–'
                      : p.delayDays > 0 || p.status === 'ON_HOLD'
                        ? fmtMd(p.endDate)
                        : `${p.remainingBusinessDays}일`}
                  </b>
                  <span className={`${s.note} ${s.num}`}>
                    <Range p={p} /> · 업무일 {p.businessDays}일
                  </span>
                </div>
                <div className={r.stat}>
                  <span className={r.statL}>업무 기록</span>
                  <b className={s.num}>{p.entryCount}건</b>
                  <span className={`${s.note} ${s.num}`}>
                    {p.lastEntryOn ? `마지막 ${dayLabel(p.lastEntryOn)}` : '아직 없음'}
                  </span>
                </div>
              </div>
              {p.approval === 'PENDING' ? (
                <div className={r.locked}>
                  <Clock className={s.icon} />
                  관리자 승인을 기다리는 중입니다 · 승인되면 기록을 적을 수 있습니다
                </div>
              ) : p.approval === 'REJECTED' ? (
                <div className={`${r.locked} ${r.rejected}`}>
                  <span>
                    <b>거절됨</b> · {p.rejectReason}
                  </span>
                  <button type='button' className={s.btn} onClick={() => setForm({ mode: 'edit', id: p.id })}>
                    고쳐서 다시 요청
                  </button>
                </div>
              ) : p.status === 'IN_PROGRESS' ? (
                <EntryWriter p={p} today={today} hol={hol} day={wday} onDayChange={setWday} />
              ) : (
                <div className={r.locked}>
                  <Lock className={s.icon} />
                  {STATUS_LABEL[p.status]}
                </div>
              )}
              {entries.length === 0 && <p className={`${s.note} ${r.empty}`}>아직 적은 기록이 없습니다</p>}
              {groupByDate(entries).map(([d, list]) => (
                <div key={d} className={r.day}>
                  <span className={`${r.dl} ${s.num} ${d === today ? r.dlToday : ''}`}>
                    {d === today ? `오늘 ${dayLabel(d).split(' ')[1]}` : dayLabel(d)}
                  </span>
                  <div>
                    {list.map((e) => (
                      <EntryItem key={e.id} entry={e} editable={p.mine} />
                    ))}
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
          entryCount={form.mode === 'edit' && p?.id === form.id ? entries.length : undefined}
          myName={me?.name || me?.username || ''}
          today={today}
          onClose={() => setForm(null)}
          onSaved={(id) => setSel(id)}
        />
      )}
    </div>
  );
}
