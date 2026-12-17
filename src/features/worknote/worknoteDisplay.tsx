import type { ProjectStatus, WnProject } from '../../hooks/worknote-api/worknoteTypes';
import { fmtMd } from './worknoteDates';
import { durationDays, progressOf, STATUS_LABEL, titleText } from './worknoteFormat';
import s from './worknote.module.css';

export function ProjectTitle({ p, withDuration = true }: { p: WnProject; withDuration?: boolean }) {
  return (
    <>
      <span className={s.ptitle} title={titleText(p.ownerName, p.title)}>
        W)WIT={p.ownerName ?? '알 수 없음'}&gt;{p.title}
      </span>
      {p.ownerDeleted && <span className={s.delTag}>삭제된 직원</span>}
      {withDuration && <span className={`${s.dur} ${s.num}`}>{durationDays(p)}일</span>}
    </>
  );
}

/** "진행도 : 45%" — bare 면 앞말 없이 숫자만(위에 이미 '진행도' 칸 이름이 있을 때) */
export function Progress({
  p,
  on,
  bare = false,
  big = false,
}: {
  p: WnProject;
  on: string;
  bare?: boolean;
  big?: boolean;
}) {
  const { pct, tone } = progressOf(p, on);
  return (
    <span className={`${s.pct} ${s[`pct_${tone}`]} ${big ? s.pctBig : ''} ${s.num}`}>
      {!bare && <span className={s.pctLabel}>진행도 : </span>}
      {p.status === 'ON_HOLD' ? '보류 · ' : ''}
      {pct}%
    </span>
  );
}

export function StatusChip({ status }: { status: ProjectStatus }) {
  if (status === 'IN_PROGRESS') return null;
  return <span className={`${s.chip} ${status === 'ON_HOLD' ? s.chipHold : s.chipDone}`}>{STATUS_LABEL[status]}</span>;
}

export function Range({ p }: { p: WnProject }) {
  return (
    <span className={s.num}>
      {fmtMd(p.startDate)} – {fmtMd(p.endDate)}
    </span>
  );
}

export function Avatar({ name, dim = false }: { name: string; dim?: boolean }) {
  return <span className={`${s.avatar} ${dim ? s.avatarDim : ''}`}>{name.slice(0, 1)}</span>;
}
