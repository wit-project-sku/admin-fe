import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, X } from 'lucide-react';
import { isWorknoteApprover, useGetMe } from '../../hooks/auth-api/useGetMe';
import {
  useApproveProject,
  usePendingProjects,
  useRejectProject,
  worknoteErrorMessage,
} from '../../hooks/worknote-api/useWorknote';
import type { WnProject } from '../../hooks/worknote-api/worknoteTypes';
import { fmtMd } from './worknoteDates';
import { PriorityChip } from './worknoteDisplay';
import { ownerTitle, titleText } from './worknoteFormat';
import b from './PendingBar.module.css';
import s from './worknote.module.css';

/** 프로젝트 탭 맨 위 — 최고관리자에게만. 팀원·관리자가 만든 프로젝트를 승인하거나 사유를 적어 거절한다(기간은 여기서 안 고친다). */
export default function PendingBar() {
  const { data: me } = useGetMe();
  const manager = isWorknoteApprover(me?.role);
  const { data } = usePendingProjects(manager);
  const [open, setOpen] = useState(true);
  if (!manager || !data || data.length === 0) return null;
  return (
    <section className={b.bar}>
      <button type='button' className={b.head} onClick={() => setOpen(!open)}>
        <span className={b.count}>{data.length}</span>
        승인 대기 프로젝트
        <span className={s.note}>팀원·관리자가 만든 프로젝트는 승인해야 기록을 적을 수 있습니다</span>
        <span className={s.spacer} />
        {open ? <ChevronUp className={s.icon} /> : <ChevronDown className={s.icon} />}
      </button>
      {open && (
        <ul className={b.list}>
          {data.map((p) => (
            <Row key={p.id} p={p} />
          ))}
        </ul>
      )}
    </section>
  );
}

function Row({ p }: { p: WnProject }) {
  const approve = useApproveProject();
  const reject = useRejectProject();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const busy = approve.isPending || reject.isPending;

  const run = async (fn: () => Promise<unknown>) => {
    setErr('');
    try {
      await fn();
    } catch (e) {
      setErr(worknoteErrorMessage(e));
    }
  };

  return (
    <li className={b.row}>
      <div className={b.main}>
        <PriorityChip priority={p.priority} scheduleItem={p.scheduleItem} />
        <span className={s.ptitle}>{titleText(ownerTitle(p), p.title)}</span>
        <span className={`${s.note} ${s.num}`}>
          {fmtMd(p.startDate)} – {fmtMd(p.endDate)} · 업무일 {p.businessDays}일
        </span>
        <span className={s.spacer} />
        {!rejecting && (
          <>
            <button type='button' className={s.btn} onClick={() => setRejecting(true)} disabled={busy}>
              <X className={s.iconSm} />
              거절
            </button>
            <button
              type='button'
              className={`${s.btn} ${s.primary}`}
              onClick={() => run(() => approve.mutateAsync(p.id))}
              disabled={busy}
            >
              <Check className={s.iconSm} />
              승인
            </button>
          </>
        )}
      </div>
      {rejecting && (
        <div className={b.reject}>
          <input
            className={s.input}
            placeholder='거절 사유 (팀원에게 보입니다)'
            maxLength={200}
            autoFocus
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <button type='button' className={s.btn} onClick={() => setRejecting(false)}>
            취소
          </button>
          <button
            type='button'
            className={`${s.btn} ${s.danger}`}
            disabled={busy || !reason.trim()}
            onClick={() => run(() => reject.mutateAsync({ id: p.id, reason: reason.trim() }))}
          >
            거절하기
          </button>
        </div>
      )}
      {err && <p className={s.fErr}>{err}</p>}
    </li>
  );
}
