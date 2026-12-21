import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { useDeleteEntry, useUpdateEntry, worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import type { WnEntry } from '../../hooks/worknote-api/worknoteTypes';
import r from './RecordTab.module.css';
import s from './worknote.module.css';

/** 업무 기록 한 덩이 — 기록 탭에서는 수정 버튼이 늘 보이고, 누르면 그 자리에서 고친다. */
export default function EntryItem({
  entry,
  editable = false,
  deletable = editable,
}: {
  entry: WnEntry;
  editable?: boolean;
  /** 수정 중 '지우기' — 기본은 수정과 같다. 최고관리자가 남의 기록을 고칠 때는 지우기 없음 */
  deletable?: boolean;
}) {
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
    if (!window.confirm('이 기록을 지울까요? 되돌릴 수 없습니다.')) return;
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
        {editable && (
          <button
            type='button'
            className={s.act}
            title='이 업무 수정'
            onClick={() => {
              setText(entry.content);
              setEditing(true);
            }}
          >
            <Pencil className={s.iconSm} />
            <span>수정</span>
          </button>
        )}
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
          {deletable && (
            <button
              type='button'
              className={`${s.btn} ${s.ghost} ${s.dangerText}`}
              onClick={remove}
              disabled={del.isPending}
            >
              <Trash2 className={s.icon} />
              지우기
            </button>
          )}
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
