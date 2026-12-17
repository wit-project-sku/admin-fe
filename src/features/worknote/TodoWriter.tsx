import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useCreateTodo, worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import type { WnProject } from '../../hooks/worknote-api/worknoteTypes';
import { WeightPicker } from './TodoItem';
import { dayLabel, fmtMd, writableDates, type HolidayMap } from './worknoteDates';
import r from './RecordTab.module.css';
import s from './worknote.module.css';

type Props = { p: WnProject; today: string; hol: HolidayMap; day: string; onDayChange: (d: string) => void };

/** 할 일 적기 — 날짜(기간 안 업무일만) · 내용 · 가중치. Enter = 추가. */
export default function TodoWriter({ p, today, hol, day, onDayChange }: Props) {
  const [text, setText] = useState('');
  const [weight, setWeight] = useState(1);
  const [err, setErr] = useState('');
  const create = useCreateTodo();
  const dates = writableDates(p, today, hol);
  const sel = dates.includes(day) ? day : dates[0];

  const submit = async () => {
    const content = text.trim();
    if (!content || !sel || create.isPending) return;
    try {
      await create.mutateAsync({ projectId: p.id, date: sel, content, weight });
      setText('');
      setErr('');
    } catch (e) {
      setErr(worknoteErrorMessage(e));
    }
  };

  if (dates.length === 0) {
    return <div className={r.locked}>남은 업무일이 없습니다 — 끝일을 늘리면 다시 적을 수 있습니다</div>;
  }
  return (
    <div className={`${s.wa} ${r.writer}`}>
      <div className={r.wRow}>
        <select
          className={`${s.input} ${s.num} ${r.wDate}`}
          value={sel}
          onChange={(e) => onDayChange(e.target.value)}
          aria-label='날짜'
        >
          {dates.map((d) => (
            <option key={d} value={d}>
              {dayLabel(d)}
              {d === today ? ' 오늘' : ''}
            </option>
          ))}
        </select>
        <input
          className={`${s.input} ${r.wInput}`}
          value={text}
          maxLength={500}
          placeholder={`${fmtMd(sel)} 할 일`}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void submit();
            }
          }}
        />
        <WeightPicker value={weight} onChange={setWeight} />
        <button
          type='button'
          className={`${s.btn} ${s.primary}`}
          onClick={submit}
          disabled={!text.trim() || create.isPending}
          title='추가 (Enter)'
        >
          <Plus className={s.icon} />
          추가
        </button>
      </div>
      {err && <p className={s.fErr}>{err}</p>}
    </div>
  );
}
