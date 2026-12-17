import { useState } from 'react';
import { useCreateEntry, worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import type { WnProject } from '../../hooks/worknote-api/worknoteTypes';
import { dayLabel, fmtMd, writableDays, type HolidayMap } from './worknoteDates';
import r from './RecordTab.module.css';
import s from './worknote.module.css';

type Props = { p: WnProject; today: string; hol: HolidayMap; day: string; onDayChange: (d: string) => void };

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/** 그날 한 일 적기 — 넓은 여러 줄 입력칸. Enter = 줄바꿈, ⌘/Ctrl+Enter = 적기(한글 조합 중에는 무시). */
export default function EntryWriter({ p, today, hol, day, onDayChange }: Props) {
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const create = useCreateEntry();
  const days = writableDays(p, today, hol);
  const sel = days.includes(day) ? day : days[0];

  const submit = async () => {
    const content = text.trim();
    if (!content || !sel || create.isPending) return;
    try {
      await create.mutateAsync({ projectId: p.id, workDate: sel, content });
      setText('');
      setErr('');
    } catch (e) {
      setErr(worknoteErrorMessage(e));
    }
  };

  if (days.length === 0) {
    return (
      <div className={r.locked}>적을 수 있는 날이 없습니다 — 오늘부터 일주일 전까지, 기간 안의 업무일에 적습니다</div>
    );
  }
  return (
    <div className={s.wa}>
      <textarea
        className={s.waT}
        rows={6}
        value={text}
        maxLength={5000}
        placeholder={`${fmtMd(sel)} 한 일`}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing) {
            e.preventDefault();
            void submit();
          }
        }}
      />
      <div className={s.waF}>
        <select
          className={`${s.input} ${s.num}`}
          value={sel}
          onChange={(e) => onDayChange(e.target.value)}
          aria-label='날짜'
        >
          {days.map((d) => (
            <option key={d} value={d}>
              {dayLabel(d)}
              {d === today ? ' 오늘' : ''}
            </option>
          ))}
        </select>
        <span className={s.note}>
          <kbd className={s.kbd}>{IS_MAC ? '⌘' : 'Ctrl'}</kbd> <kbd className={s.kbd}>Enter</kbd> 로 적기
        </span>
        {err && (
          <span className={s.fErr} style={{ margin: 0 }}>
            {err}
          </span>
        )}
        <span className={s.spacer} />
        <button
          type='button'
          className={`${s.btn} ${s.primary}`}
          onClick={submit}
          disabled={!text.trim() || create.isPending}
        >
          적기
        </button>
      </div>
    </div>
  );
}
