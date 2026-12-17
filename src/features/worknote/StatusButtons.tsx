import { useState } from 'react';
import { isRemainingConflict, useSetStatus, worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import type { ProjectStatus, WnProject } from '../../hooks/worknote-api/worknoteTypes';
import { STATUS_LABEL, STATUSES } from './worknoteFormat';
import s from './worknote.module.css';

/**
 * 상태 버튼 — 눌러서 바로 바꾼다. 담당이 아니면 보기만.
 * 남은 할 일이 있는데 완료로 바꾸면 '모두 완료 처리 / 지우기'를 묻는다.
 */
export default function StatusButtons({ p, left }: { p: WnProject; left: number }) {
  const set = useSetStatus();
  const [ask, setAsk] = useState(false);
  const [err, setErr] = useState('');

  const change = async (status: ProjectStatus, remaining?: 'COMPLETE' | 'DELETE') => {
    if (status === p.status) return;
    if (status === 'DONE' && left > 0 && !remaining) return setAsk(true);
    try {
      await set.mutateAsync({ id: p.id, status, remaining });
      setAsk(false);
      setErr('');
    } catch (e) {
      if (isRemainingConflict(e)) return setAsk(true);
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
      {ask && (
        <span className={s.stAsk}>
          체크하지 않은 할 일 <b className={s.num}>{left}</b>개
          <button type='button' className={`${s.btn} ${s.primary}`} onClick={() => change('DONE', 'COMPLETE')}>
            모두 완료 처리
          </button>
          <button type='button' className={`${s.btn} ${s.dangerText}`} onClick={() => change('DONE', 'DELETE')}>
            지우기
          </button>
          <button type='button' className={`${s.btn} ${s.ghost}`} onClick={() => setAsk(false)}>
            취소
          </button>
        </span>
      )}
      {err && <span className={s.fErr}>{err}</span>}
    </span>
  );
}
