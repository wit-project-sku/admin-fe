import type { Priority, ProjectStatus, WnProject } from '../../hooks/worknote-api/worknoteTypes';
import { fmtMd } from './worknoteDates';
import { ownerTitle, PRIORITY_LABEL, SCHEDULE_LABEL, STATUS_LABEL, titleText, toneOf } from './worknoteFormat';
import s from './worknote.module.css';

export function ProjectTitle({ p, withDuration = true }: { p: WnProject; withDuration?: boolean }) {
  return (
    <>
      <PriorityChip priority={p.priority} scheduleItem={p.scheduleItem} />
      <span className={s.ptitle} title={titleText(ownerTitle(p), p.title)} data-ptitle>
        W)WIT={ownerTitle(p) ?? '알 수 없음'}&gt;{p.title}
      </span>
      {p.ownerDeleted && <span className={s.delTag}>삭제된 팀원</span>}
      {p.approval !== 'APPROVED' && <ApprovalChip p={p} />}
      <ScheduleTag p={p} />
      {withDuration && (
        <span className={`${s.dur} ${s.num}`} title='주말·공휴일을 뺀 업무일'>
          {p.businessDays}일
        </span>
      )}
    </>
  );
}

/** 승인 대기 · 거절 — 승인된 것은 표시하지 않는다 */
export function ApprovalChip({ p }: { p: WnProject }) {
  if (p.approval === 'APPROVED') return null;
  return (
    <span className={`${s.chip} ${s[`chipAp_${p.approval}`]}`} title={p.rejectReason ?? undefined}>
      {p.approval === 'PENDING' ? '승인 대기' : '거절됨'}
    </span>
  );
}

/** 일정 — 진행 중이면 '+N일 지연'(보류는 세지 않음), 완료면 '완료(-N일 단축)'·'완료(+N일 지연)'·'완료' (업무일) */
export function scheduleText(p: WnProject): { text: string; tone: 'Delay' | 'Early' | 'Late' | 'On' } | null {
  if (p.status !== 'DONE') return p.delayDays > 0 ? { text: `+${p.delayDays}일 지연`, tone: 'Delay' } : null;
  const d = p.doneDiffDays;
  if (d == null) return null;
  if (d > 0) return { text: `완료(-${d}일 단축)`, tone: 'Early' };
  if (d < 0) return { text: `완료(+${-d}일 지연)`, tone: 'Late' };
  return { text: '완료', tone: 'On' };
}

export function ScheduleTag({ p }: { p: WnProject }) {
  const t = scheduleText(p);
  if (!t) return null;
  return <span className={`${s.dTag} ${s[`dTag${t.tone}`]}`}>{t.text}</span>;
}

/** 우선순위 태그 — 긴급·우선·보통·여유 모두 늘 보인다. 일정이면 우선순위 대신 '일정' */
export function PriorityChip({
  priority,
  scheduleItem,
  team,
}: {
  priority: Priority;
  scheduleItem?: boolean;
  team?: string | null;
}) {
  const name = scheduleItem ? SCHEDULE_LABEL : PRIORITY_LABEL[priority];
  const label = team ? `${name}=${team}` : name;
  return (
    <span
      className={`${s.prio} ${scheduleItem ? s.prio_SCHEDULE : s[`prio_${priority}`]}`}
      title={scheduleItem ? label : `우선순위 ${label}`}
    >
      {label}
    </span>
  );
}

/** 진행률(담당자가 직접 정한 값) */
export function Progress({ p, today, big = false }: { p: WnProject; today: string; big?: boolean }) {
  const tone = toneOf(p, today);
  return (
    <span className={`${s.pct} ${s[`pct_${tone}`]} ${big ? s.pctBig : ''} ${s.num}`} title={`진행률 ${p.progress}%`}>
      {p.progress}%
    </span>
  );
}

/** 진행 막대 — 담당자가 입력한 진행률만 */
export function ProgressBar({ p, today, w }: { p: WnProject; today: string; w?: number }) {
  const tone = toneOf(p, today);
  return (
    <span className={s.pbar} style={w ? { width: w } : undefined} title={`진행률 ${p.progress}%`}>
      <span className={`${s.pbarFill} ${s[`pbar_${tone}`]}`} style={{ width: `${p.progress}%` }} />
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
