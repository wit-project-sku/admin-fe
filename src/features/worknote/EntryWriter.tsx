import { useState } from 'react';
import { useCreateEntry, worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import { dayLabel, fmtMd, writableDays } from './worknoteDates';
import s from './worknote.module.css';

type Props = { projectId: number; today: string; day: string; onDayChange: (d: string) => void };

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/** 업무 입력칸 — 여러 줄. Enter = 줄바꿈, ⌘/Ctrl+Enter = 적기(한글 조합 중에는 무시). */
export default function EntryWriter({ projectId, today, day, onDayChange }: Props) {
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const create = useCreateEntry();

  const submit = async () => {
    const content = text.trim();
    if (!content || create.isPending) return;
    try {
      await create.mutateAsync({ projectId, workDate: day, content });
      setText('');
      setErr('');
    } catch (e) {
      setErr(worknoteErrorMessage(e));
    }
  };

  return (
    <div className={s.wa}>
      <textarea
        className={s.waT}
        rows={4}
        value={text}
        maxLength={5000}
        placeholder={`${fmtMd(day)} 한 일을 적습니다. 여러 줄로 적어도 됩니다`}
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
          value={day}
          onChange={(e) => onDayChange(e.target.value)}
          title='적을 날'
        >
          {writableDays(today).map((d) => (
            <option key={d} value={d}>
              {dayLabel(d)}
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
