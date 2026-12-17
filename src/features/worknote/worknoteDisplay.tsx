import type { Priority, ProjectStatus, WnProject } from '../../hooks/worknote-api/worknoteTypes';
import { fmtMd } from './worknoteDates';
import { PRIORITY_LABEL, STATUS_LABEL, titleText, toneOf } from './worknoteFormat';
import s from './worknote.module.css';

export function ProjectTitle({ p, withDuration = true }: { p: WnProject; withDuration?: boolean }) {
  return (
    <>
      <PriorityChip priority={p.priority} />
      <span className={s.ptitle} title={titleText(p.ownerName, p.title)}>
        W)WIT={p.ownerName ?? '알 수 없음'}&gt;{p.title}
      </span>
      {p.ownerDeleted && <span className={s.delTag}>삭제된 팀원</span>}
      {withDuration && (
        <span className={`${s.dur} ${s.num}`} title='주말·공휴일을 뺀 업무일'>
          {p.businessDays}일
        </span>
      )}
    </>
  );
}

/** 우선순위 — 중(기본)은 표시하지 않는다 */
export function PriorityChip({ priority, always = false }: { priority: Priority; always?: boolean }) {
  if (priority === 'MEDIUM' && !always) return null;
  return (
    <span className={`${s.prio} ${s[`prio_${priority}`]}`} title={`우선순위 ${PRIORITY_LABEL[priority]}`}>
      {PRIORITY_LABEL[priority]}
    </span>
  );
}

/** 진행률(완료 가중치 ÷ 전체 가중치). 할 일이 없으면 – */
export function Progress({ p, today, big = false }: { p: WnProject; today: string; big?: boolean }) {
  const tone = toneOf(p, today);
  return (
    <span
      className={`${s.pct} ${s[`pct_${tone}`]} ${big ? s.pctBig : ''} ${s.num}`}
      title={`진행률 ${p.progress ?? '–'}% · 일정 경과 ${p.schedule}%`}
    >
      {p.progress == null ? '–' : `${p.progress}%`}
    </span>
  );
}

/** 진행 막대 + 일정 경과 세로선. 막대가 선보다 짧으면 일정보다 늦다 */
export function ProgressBar({ p, today, w }: { p: WnProject; today: string; w?: number }) {
  const tone = toneOf(p, today);
  return (
    <span
      className={s.pbar}
      style={w ? { width: w } : undefined}
      title={`진행률 ${p.progress ?? '–'}% · 일정 경과 ${p.schedule}%`}
    >
      <span className={`${s.pbarFill} ${s[`pbar_${tone}`]}`} style={{ width: `${p.progress ?? 0}%` }} />
      {p.status !== 'DONE' && <span className={s.pbarNow} style={{ left: `${p.schedule}%` }} />}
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
