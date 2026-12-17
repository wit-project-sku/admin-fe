import { useState } from 'react';
import { useSetStatus, worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import type { ProjectStatus, WnProject } from '../../hooks/worknote-api/worknoteTypes';
import { STATUS_LABEL, STATUSES } from './worknoteFormat';
import s from './worknote.module.css';

/** 상태 버튼 — 눌러서 바로 바꾼다. 담당이 아니면 보기만. 기간이 지나도 저절로 바뀌지 않는다. */
export default function StatusButtons({ p }: { p: WnProject }) {
  const set = useSetStatus();
  const [err, setErr] = useState('');

  const change = async (status: ProjectStatus) => {
    if (status === p.status) return;
    try {
      await set.mutateAsync({ id: p.id, status });
      setErr('');
    } catch (e) {
      setErr(worknoteErrorMessage(e));
    }
  };

  return (
    <span className={s.stWrap}>
      <span className={s.stBtns} role='group' aria-label='상태'>
        {STATUSES.map((st) => (
          <button
            key={st}
            type='button'
            className={`${s.stBtn} ${s[`st_${st}`]} ${st === p.status ? s.stOn : ''}`}
            aria-pressed={st === p.status}
            disabled={!p.mine || set.isPending}
            onClick={() => change(st)}
          >
            <i />
            {STATUS_LABEL[st]}
          </button>
        ))}
      </span>
      {err && <span className={s.fErr}>{err}</span>}
    </span>
  );
}
