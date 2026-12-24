import { useState } from 'react';
import { Lock, Trash2 } from 'lucide-react';
import { isWorknoteApprover, useGetMe } from '../../hooks/auth-api/useGetMe';
import { useMyProfile } from '../../hooks/user-api/useStaffProfile';
import {
  usePeople,
  useCreateProject,
  useDeleteProject,
  useUpdateProject,
  worknoteErrorMessage,
} from '../../hooks/worknote-api/useWorknote';
import type { Priority, WnProject } from '../../hooks/worknote-api/worknoteTypes';
import { useHolidayMap } from './useHolidayMap';
import WnModal from './WnModal';
import { addDays, isOff } from './worknoteDates';
import { Avatar } from './worknoteDisplay';
import { MembersPicker, OwnerSelect } from './PeoplePicker';
import { PRIORITIES, PRIORITY_LABEL, SCHEDULE_LABEL, titleText, withText } from './worknoteFormat';
import s from './worknote.module.css';

type Props = {
  /** 고칠 프로젝트. 없으면 새로 만든다 */
  project?: WnProject;
  entryCount?: number;
  myName: string;
  today: string;
  onClose: () => void;
  onSaved?: (id: number | null) => void;
};

/**
 * 프로젝트 만들기·고치기 — 만든 사람이 담당이고, 담당 이름이 제목 앞머리에 들어간다.
 * 최고관리자가 만들면 바로 승인, 그 밖(관리자 포함)은 승인 대기. 승인 뒤 기간은 최고관리자만 바꾼다.
 * 최고관리자는 남의 프로젝트도 이름·기간·우선순위를 다 고친다(지우기는 담당만).
 */
export default function ProjectFormModal({
  project: projectProp,
  entryCount = 0,
  myName,
  today,
  onClose,
  onSaved,
}: Props) {
  // 연 순간의 프로젝트로 고정 — 지운 뒤 목록을 다시 받는 사이 '새 프로젝트' 창으로 바뀌어 보이지 않게
  const [project] = useState(projectProp);
  const { data: me } = useGetMe();
  // 새 프로젝트 제목 미리보기 — 내 닉네임이 있으면 닉네임
  const { data: myProfile } = useMyProfile();
  const myTitle = myProfile?.nickname?.trim() || myName;
  const manager = isWorknoteApprover(me?.role);
  const lockPeriod = !!project && !project.canEditPeriod;
  // 고칠 수 없는 남의 프로젝트 — 서버가 막지만 창도 기간만 보여 준다
  const periodOnly = !!project && !project.canEdit;
  const rejected = project?.approval === 'REJECTED';
  const [title, setTitle] = useState(project?.title ?? '');
  const [start, setStart] = useState(project?.startDate ?? today);
  const [end, setEnd] = useState(project?.endDate ?? addDays(today, 4));
  const [priority, setPriority] = useState<Priority>(project?.priority ?? 'MEDIUM');
  // 일정 — 우선순위 자리에 함께 두고 최고관리자만 고른다. 고르면 우선순위는 쓰지 않는다(서버가 보통으로 저장)
  const [scheduleItem, setScheduleItem] = useState(project?.scheduleItem ?? false);
  const { data: people = [] } = usePeople();
  const meId = me?.userId ?? 0;
  // 담당 — 새로 만들 때 최고관리자만 남을 고른다. 고르지 않으면 나
  const [ownerId, setOwnerId] = useState(project?.ownerId ?? meId);
  const owner = ownerId || meId;
  const [memberIds, setMemberIds] = useState<number[]>(project?.members?.map((m) => m.userId) ?? []);
  const titleOf = (id: number) => {
    const x = people.find((y) => y.userId === id);
    return x ? x.titleName : id === meId ? myTitle : '';
  };
  const members = memberIds.filter((id) => id !== owner).map((id) => ({ titleName: titleOf(id) }));
  const hol = useHolidayMap(start || today, end || today);
  let bdays = 0;
  for (let d = start; start && end && d <= end && bdays < 1000; d = addDays(d, 1)) if (!isOff(d, hol)) bdays++;
  const [confirmDel, setConfirmDel] = useState(false);
  const [err, setErr] = useState('');
  const create = useCreateProject();
  const update = useUpdateProject();
  const del = useDeleteProject();
  const busy = create.isPending || update.isPending || del.isPending;

  const save = async () => {
    if (!title.trim()) return setErr('프로젝트 이름을 적어 주세요');
    if (!start || !end) return setErr('시작일과 끝일은 꼭 정해야 합니다');
    if (end < start) return setErr('끝일이 시작일보다 빠릅니다');
    const body = {
      title: title.trim(),
      startDate: start,
      endDate: end,
      priority,
      ...(manager ? { scheduleItem } : {}),
      memberIds: memberIds.filter((id) => id !== owner),
      ...(project ? {} : { ownerId: owner }),
    };
    try {
      if (project) {
        await update.mutateAsync({ id: project.id, body });
        onSaved?.(project.id);
      } else {
        const created = await create.mutateAsync(body);
        onSaved?.(created.id);
      }
      onClose();
    } catch (e) {
      setErr(worknoteErrorMessage(e));
    }
  };

  const remove = async () => {
    if (!project) return;
    try {
      await del.mutateAsync(project.id);
      onSaved?.(null);
      onClose();
    } catch (e) {
      setErr(worknoteErrorMessage(e));
    }
  };

  return (
    <WnModal title={periodOnly ? '기간 수정' : project ? '프로젝트 수정' : '새 프로젝트'} onClose={onClose}>
      {rejected && (
        <p className={s.rejectBox}>
          <b>거절됨</b> {project.rejectReason}
          <span className={s.note}>고쳐서 저장하면 다시 승인을 요청합니다</span>
        </p>
      )}
      <div className={s.fGrid}>
        <span className={s.fL}>담당</span>
        {!project && manager ? (
          <div>
            <OwnerSelect people={people} value={owner} meId={meId} onChange={setOwnerId} />
            {owner !== meId && (
              <p className={s.note}>담당이 기록·진행률을 적습니다. 최고관리자가 만들어 승인 없이 바로 시작합니다</p>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Avatar name={project?.ownerName ?? myName} />
            <span>{project?.ownerName ?? myName}</span>
            {project?.assignedByName && <span className={s.note}>{project.assignedByName} 님이 지정</span>}
          </div>
        )}
        <span className={s.fL}>공동 작업자</span>
        <div>
          <MembersPicker
            people={people}
            ownerId={owner}
            value={memberIds}
            disabled={periodOnly}
            onChange={setMemberIds}
          />
          <p className={s.note}>프로젝트 수정 및 진행률 업데이트는 담당자만 할 수 있습니다.</p>
        </div>
        <label className={s.fL} htmlFor='wn-title'>
          프로젝트 이름
        </label>
        <input
          id='wn-title'
          className={s.input}
          value={title}
          maxLength={200}
          autoFocus={!periodOnly}
          disabled={periodOnly}
          placeholder='예: 롯데 키오스크 UIUX 개선'
          onChange={(e) => setTitle(e.target.value)}
        />
        <span className={s.fL}>기간</span>
        <div className={s.fDates}>
          <input
            type='date'
            className={`${s.input} ${s.num}`}
            value={start}
            disabled={lockPeriod}
            onChange={(e) => setStart(e.target.value)}
          />
          <span>–</span>
          <input
            type='date'
            className={`${s.input} ${s.num}`}
            value={end}
            min={start}
            disabled={lockPeriod}
            onChange={(e) => setEnd(e.target.value)}
          />
          <span className={`${s.note} ${s.num}`}>{start && end && end >= start ? `업무일 ${bdays}일` : ''}</span>
          {lockPeriod && (
            <span className={s.lockNote}>
              <Lock className={s.iconSm} />
              승인된 프로젝트의 기간은 최고관리자만 바꿀 수 있습니다
            </span>
          )}
          {project?.approval === 'APPROVED' && !lockPeriod && (
            <span className={s.lockNote}>기간을 바꾸면 변경 이력이 남습니다</span>
          )}
        </div>
        <span className={s.fL}>우선순위</span>
        <div>
          <div className={`${s.seg} ${s.segDark}`}>
            {PRIORITIES.map((pr) => (
              <button
                key={pr}
                type='button'
                className={!scheduleItem && pr === priority ? s.on : ''}
                disabled={periodOnly || (scheduleItem && !manager)}
                onClick={() => {
                  setPriority(pr);
                  setScheduleItem(false);
                }}
              >
                {PRIORITY_LABEL[pr]}
              </button>
            ))}
            {(manager || scheduleItem) && (
              <>
                <span className={s.segDiv} aria-hidden />
                <button
                  type='button'
                  className={scheduleItem ? s.on : ''}
                  disabled={periodOnly || !manager}
                  onClick={() => setScheduleItem(true)}
                >
                  {SCHEDULE_LABEL}
                </button>
              </>
            )}
          </div>
          {manager && <p className={s.fHint}>"일정"을 선택하면 캘린더에서 최상단에 노출됩니다.</p>}
        </div>
      </div>
      <div className={s.fPreview}>
        <span className={s.note}>표시되는 제목</span>
        <span className={s.ptitle}>
          {titleText(
            (project ? (project.titleName ?? project.ownerName ?? '') : owner === meId ? myTitle : titleOf(owner)) +
              withText(members),
            title || '프로젝트 이름',
          )}
        </span>
      </div>
      {err && <p className={s.fErr}>{err}</p>}
      <div className={s.modalF}>
        {!project && !manager && <span className={s.note}>최고관리자가 승인하면 기록을 적을 수 있습니다</span>}
        {project &&
          project.canDelete &&
          !periodOnly &&
          (confirmDel ? (
            <>
              <span className={s.fErr} style={{ margin: 0 }}>
                기록 <span className={s.num}>{entryCount}</span>건도 함께 지워집니다
              </span>
              <button type='button' className={`${s.btn} ${s.danger}`} onClick={remove} disabled={busy}>
                지우기
              </button>
            </>
          ) : (
            <button type='button' className={`${s.btn} ${s.ghost} ${s.dangerText}`} onClick={() => setConfirmDel(true)}>
              <Trash2 className={s.icon} />
              프로젝트 지우기
            </button>
          ))}
        <span className={s.spacer} />
        <button type='button' className={s.btn} onClick={onClose}>
          취소
        </button>
        <button type='button' className={`${s.btn} ${s.primary}`} onClick={save} disabled={busy}>
          {rejected ? '다시 요청' : project ? '저장' : manager ? '만들기' : '승인 요청'}
        </button>
      </div>
    </WnModal>
  );
}
