import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { useDeleteEntry, useUpdateEntry, worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import type { WnEntry } from '../../hooks/worknote-api/worknoteTypes';
import r from './RecordTab.module.css';
import s from './worknote.module.css';

/** 기록 탭의 업무 한 줄 — 고치기 버튼은 늘 보이고, 누르면 그 자리에서 고친다. */
export default function EntryItem({ entry }: { entry: WnEntry }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(entry.content);
  const [err, setErr] = useState('');
  const update = useUpdateEntry();
  const del = useDeleteEntry();

  const save = async () => {
    const content = text.trim();
    if (!content) return;
    try {
      await update.mutateAsync({ id: entry.id, content });
      setEditing(false);
      setErr('');
    } catch (e) {
      setErr(worknoteErrorMessage(e));
    }
  };
  const remove = async () => {
    try {
      await del.mutateAsync(entry.id);
    } catch (e) {
      setErr(worknoteErrorMessage(e));
    }
  };

  if (!editing) {
    return (
      <div className={r.e}>
        <span className={s.etx}>{entry.content}</span>
        <button
          type='button'
          className={s.act}
          title='이 업무 고치기'
          onClick={() => {
            setText(entry.content);
            setEditing(true);
          }}
        >
          <Pencil className={s.iconSm} />
          <span>고치기</span>
        </button>
      </div>
    );
  }
  return (
    <div className={r.e}>
      <span className={s.entEdit}>
        <textarea
          className={s.waT}
          rows={3}
          value={text}
          maxLength={5000}
          autoFocus
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void save();
            }
            if (e.key === 'Escape') setEditing(false);
          }}
        />
        {err && (
          <span className={s.fErr} style={{ margin: 0 }}>
            {err}
          </span>
        )}
        <span className={s.entEditF}>
          <button
            type='button'
            className={`${s.btn} ${s.ghost} ${s.dangerText}`}
            onClick={remove}
            disabled={del.isPending}
          >
            <Trash2 className={s.icon} />
            지우기
          </button>
          <span className={s.spacer} />
          <button type='button' className={s.btn} onClick={() => setEditing(false)}>
            취소
          </button>
          <button
            type='button'
            className={`${s.btn} ${s.primary}`}
            onClick={save}
            disabled={!text.trim() || update.isPending}
          >
            저장
          </button>
        </span>
      </span>
      <span />
    </div>
  );
}
