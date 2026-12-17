import { useState } from 'react';
import { CalendarArrowUp, Check, GripVertical, Pencil, Trash2 } from 'lucide-react';
import {
  useCheckTodo,
  useDeleteTodo,
  useMoveTodo,
  useUpdateTodo,
  worknoteErrorMessage,
} from '../../hooks/worknote-api/useWorknote';
import type { WnProject, WnTodo } from '../../hooks/worknote-api/worknoteTypes';
import { dayLabel, fmtMd, writableDates, type HolidayMap } from './worknoteDates';
import s from './worknote.module.css';

export function Weight({ n }: { n: number }) {
  return (
    <span className={s.wt} title={`가중치 ${n}`}>
      {[1, 2, 3].map((i) => (
        <i key={i} className={i <= n ? s.wtOn : ''} />
      ))}
    </span>
  );
}

type Props = {
  todo: WnTodo;
  project: WnProject;
  today: string;
  hol: HolidayMap;
  /** 위에 프로젝트 이름을 붙인다(급한 업무 목록) */
  label?: React.ReactNode;
  /** 날짜를 보인다(급한 업무 목록) */
  showDate?: boolean;
  /** 수정·지우기·옮기기 칸을 보인다(기록 탭) */
  editable?: boolean;
};

/** 할 일 한 줄 — 체크, 놓친 할 일은 [완료]·[오늘로], 기록 탭에서는 고치기·끌어 옮기기 */
export default function TodoItem({ todo: t, project: p, today, hol, label, showDate, editable }: Props) {
  const check = useCheckTodo();
  const move = useMoveTodo();
  const update = useUpdateTodo();
  const del = useDeleteTodo();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(t.content);
  const [weight, setWeight] = useState(t.weight);
  const [date, setDate] = useState(t.date);
  const [err, setErr] = useState('');
  const open = p.mine && p.status === 'IN_PROGRESS';
  // 체크는 서버 응답 전에 먼저 보여 준다
  const [opt, setOpt] = useState<boolean | null>(null);
  const busy = check.isPending || move.isPending;

  const run = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      setErr('');
      return true;
    } catch (e) {
      setErr(worknoteErrorMessage(e));
      return false;
    }
  };
  const save = async () => {
    const content = text.trim();
    if (!content) return;
    const ok = await run(async () => {
      await update.mutateAsync({ id: t.id, content, weight });
      if (date !== t.date) await move.mutateAsync({ id: t.id, date });
    });
    if (ok) setEditing(false);
  };

  if (editing) {
    const dates = writableDates(p, today, hol);
    if (!dates.includes(t.date)) dates.unshift(t.date);
    return (
      <div className={s.todoEdit}>
        <input
          className={s.input}
          value={text}
          maxLength={500}
          autoFocus
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) void save();
            if (e.key === 'Escape') setEditing(false);
          }}
        />
        <span className={s.todoEditF}>
          <WeightPicker value={weight} onChange={setWeight} />
          {!t.done && (
            <select
              className={`${s.input} ${s.num}`}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              title='날짜'
            >
              {dates.map((d) => (
                <option key={d} value={d} disabled={d < today}>
                  {dayLabel(d)}
                </option>
              ))}
            </select>
          )}
          {err && <span className={s.fErr}>{err}</span>}
          <span className={s.spacer} />
          <button
            type='button'
            className={s.iconBtn}
            title='지우기'
            onClick={() => run(() => del.mutateAsync(t.id))}
            disabled={del.isPending}
          >
            <Trash2 className={`${s.icon} ${s.dangerText}`} />
          </button>
          <button type='button' className={s.btn} onClick={() => setEditing(false)}>
            취소
          </button>
          <button type='button' className={`${s.btn} ${s.primary}`} onClick={save} disabled={!text.trim()}>
            저장
          </button>
        </span>
      </div>
    );
  }

  const drag = editable && open && !t.done;
  return (
    <div
      className={`${s.todo} ${t.done ? s.todoDone : ''} ${t.missed ? s.todoMissed : ''}`}
      draggable={drag}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/wn-todo', String(t.id));
        e.dataTransfer.effectAllowed = 'move';
      }}
    >
      <input
        type='checkbox'
        className={s.chk}
        checked={opt ?? t.done}
        disabled={!open || busy}
        aria-label={t.content}
        onChange={(e) => {
          const done = e.target.checked;
          setOpt(done);
          void run(() => check.mutateAsync({ id: t.id, done })).finally(() => setOpt(null));
        }}
      />
      <span className={s.todoBody}>
        {label && <span className={s.todoLabel}>{label}</span>}
        <span className={s.etx}>{t.content}</span>
        {err && <span className={s.fErr}>{err}</span>}
      </span>
      <span className={s.todoMeta}>
        {t.missed && <span className={s.missTag}>놓침 {fmtMd(t.date)}</span>}
        {!t.missed && showDate && <span className={s.num}>{fmtMd(t.date)}</span>}
        {t.late && t.doneOn && <span className={s.lateTag}>늦게 완료 {fmtMd(t.doneOn)}</span>}
        <Weight n={t.weight} />
        {t.missed && open && (
          <>
            <button
              type='button'
              className={s.act}
              title='지금 완료로 체크(늦은 완료로 남는다)'
              disabled={busy}
              onClick={() => run(() => check.mutateAsync({ id: t.id, done: true }))}
            >
              <Check className={s.iconSm} />
              <span>완료</span>
            </button>
            <button
              type='button'
              className={s.act}
              title='오늘 할 일로 옮기기'
              disabled={busy}
              onClick={() => run(() => move.mutateAsync({ id: t.id, date: 'TODAY' }))}
            >
              <CalendarArrowUp className={s.iconSm} />
              <span>오늘로</span>
            </button>
          </>
        )}
        {editable && p.mine && (
          <button
            type='button'
            className={s.iconBtn}
            title='할 일 수정'
            onClick={() => {
              setText(t.content);
              setWeight(t.weight);
              setDate(t.date);
              setEditing(true);
            }}
          >
            <Pencil className={s.iconSm} />
          </button>
        )}
        {drag && <GripVertical className={`${s.iconSm} ${s.grip}`} aria-hidden />}
      </span>
    </div>
  );
}

/** 가중치 1~3 — 클수록 오래 걸리거나 어렵다 */
export function WeightPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <span className={s.wGroup} role='group' aria-label='가중치'>
      <span className={s.wLbl}>가중치</span>
      <span className={s.wPick}>
        {[1, 2, 3].map((n) => (
          <button
            key={n}
            type='button'
            className={n === value ? s.on : ''}
            aria-pressed={n === value}
            title={`가중치 ${n}${n === 1 ? ' — 가벼움' : n === 3 ? ' — 오래 걸리거나 어려움' : ''}`}
            onClick={() => onChange(n)}
          >
            <Weight n={n} />
          </button>
        ))}
      </span>
    </span>
  );
}
