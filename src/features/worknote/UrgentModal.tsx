import { useState } from 'react';
import { useCreateUrgent, worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import { WeightPicker } from './TodoItem';
import WnModal from './WnModal';
import s from './worknote.module.css';

/** 긴급 업무 — 제목만 받아 오늘 하루짜리 긴급 프로젝트와 할 일 1개를 만든다 */
export default function UrgentModal({ onClose, onSaved }: { onClose: () => void; onSaved: (id: number) => void }) {
  const [title, setTitle] = useState('');
  const [weight, setWeight] = useState(2);
  const [err, setErr] = useState('');
  const create = useCreateUrgent();

  const save = async () => {
    if (!title.trim()) return setErr('무슨 일인지 적어 주세요');
    try {
      const p = await create.mutateAsync({ title: title.trim(), weight });
      onSaved(p.id);
      onClose();
    } catch (e) {
      setErr(worknoteErrorMessage(e));
    }
  };

  return (
    <WnModal title='긴급 업무' onClose={onClose}>
      <div className={s.fGrid}>
        <label className={s.fL} htmlFor='wn-urgent'>
          무슨 일
        </label>
        <input
          id='wn-urgent'
          className={s.input}
          value={title}
          maxLength={200}
          autoFocus
          placeholder='예: W003 카드 단말기 응답 없음'
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && void save()}
        />
        <span className={s.fL}>가중치</span>
        <div>
          <WeightPicker value={weight} onChange={setWeight} />
        </div>
      </div>
      {err && <p className={s.fErr}>{err}</p>}
      <div className={s.modalF}>
        <span className={s.spacer} />
        <button type='button' className={s.btn} onClick={onClose}>
          취소
        </button>
        <button type='button' className={`${s.btn} ${s.danger}`} onClick={save} disabled={create.isPending}>
          만들기
        </button>
      </div>
    </WnModal>
  );
}
