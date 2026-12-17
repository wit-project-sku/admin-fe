import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useCreateTodo, useMoveTodo, worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import type { WnProject } from '../../hooks/worknote-api/worknoteTypes';
import { WeightPicker } from './TodoItem';
import { dow, fmtMd, writableDates, type HolidayMap } from './worknoteDates';
import r from './RecordTab.module.css';
import s from './worknote.module.css';

type Props = { p: WnProject; today: string; hol: HolidayMap; day: string; onDayChange: (d: string) => void };

/** 할 일 적기 — 날짜(업무일만) · 내용 · 가중치. Enter = 추가. 날짜 칸에 할 일을 끌어다 놓으면 그날로 옮긴다. */
export default function TodoWriter({ p, today, hol, day, onDayChange }: Props) {
  const [text, setText] = useState('');
  const [weight, setWeight] = useState(1);
  const [err, setErr] = useState('');
  const [over, setOver] = useState<string | null>(null);
  const create = useCreateTodo();
  const move = useMoveTodo();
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
      <div className={r.chips} role='radiogroup' aria-label='날짜'>
        {dates.map((d) => (
          <button
            key={d}
            type='button'
            role='radio'
            aria-checked={d === sel}
            className={`${r.dchip} ${d === sel ? r.dchipOn : ''} ${over === d ? r.dchipOver : ''}`}
            onClick={() => onDayChange(d)}
            onDragOver={(e) => {
              if (!e.dataTransfer.types.includes('text/wn-todo')) return;
              e.preventDefault();
              setOver(d);
            }}
            onDragLeave={() => setOver(null)}
            onDrop={async (e) => {
              setOver(null);
              const id = Number(e.dataTransfer.getData('text/wn-todo'));
              if (!id) return;
              try {
                await move.mutateAsync({ id, date: d });
                setErr('');
              } catch (x) {
                setErr(worknoteErrorMessage(x));
              }
            }}
          >
            <span>{d === today ? '오늘' : dow(d)}</span>
            <b className={s.num}>{fmtMd(d)}</b>
          </button>
        ))}
      </div>
      <div className={r.wRow}>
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
