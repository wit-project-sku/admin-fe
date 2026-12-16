import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  useCreateProject,
  useDeleteProject,
  useUpdateProject,
  worknoteErrorMessage,
} from '../../hooks/worknote-api/useWorknote';
import type { ProjectStatus, WnProject } from '../../hooks/worknote-api/worknoteTypes';
import WnModal from './WnModal';
import { addDays, daysBetween } from './worknoteDates';
import { Avatar } from './worknoteDisplay';
import { STATUS_LABEL, titleText } from './worknoteFormat';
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

const STATUSES: ProjectStatus[] = ['IN_PROGRESS', 'DONE', 'ON_HOLD'];

/** 프로젝트 만들기·고치기 — 만든 사람이 담당이고, 담당 이름이 제목 앞머리에 들어간다. */
export default function ProjectFormModal({ project, entryCount = 0, myName, today, onClose, onSaved }: Props) {
  const [title, setTitle] = useState(project?.title ?? '');
  const [start, setStart] = useState(project?.startDate ?? today);
  const [end, setEnd] = useState(project?.endDate ?? addDays(today, 4));
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? 'IN_PROGRESS');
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
    const body = { title: title.trim(), startDate: start, endDate: end };
    try {
      if (project) {
        await update.mutateAsync({ id: project.id, body: { ...body, status } });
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
    <WnModal title={project ? '프로젝트 고치기' : '새 프로젝트'} onClose={onClose}>
      <div className={s.fGrid}>
        <span className={s.fL}>담당</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Avatar name={project?.ownerName ?? myName} />
          <span>{project?.ownerName ?? myName}</span>
          <span className={s.note}>만든 사람이 담당합니다 · 제목에 자동으로 들어갑니다</span>
        </div>
        <label className={s.fL} htmlFor='wn-title'>
          프로젝트 이름
        </label>
        <input
          id='wn-title'
          className={s.input}
          value={title}
          maxLength={200}
          autoFocus
          placeholder='예: 롯데 키오스크 UIUX 개선'
          onChange={(e) => setTitle(e.target.value)}
        />
        <span className={s.fL}>기간</span>
        <div className={s.fDates}>
          <input
            type='date'
            className={`${s.input} ${s.num}`}
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
          <span>–</span>
          <input
            type='date'
            className={`${s.input} ${s.num}`}
            value={end}
            min={start}
            onChange={(e) => setEnd(e.target.value)}
          />
          <span className={`${s.note} ${s.num}`}>
            {start && end && end >= start ? `${daysBetween(start, end) + 1}일` : ''}
          </span>
        </div>
        {project && (
          <>
            <span className={s.fL}>상태</span>
            <div>
              <div className={`${s.seg} ${s.segDark}`}>
                {STATUSES.map((st) => (
                  <button key={st} type='button' className={st === status ? s.on : ''} onClick={() => setStatus(st)}>
                    {STATUS_LABEL[st]}
                  </button>
                ))}
              </div>
              {status !== 'IN_PROGRESS' && <p className={s.note}>진행 중이 아니면 업무를 새로 적을 수 없습니다</p>}
            </div>
          </>
        )}
      </div>
      <div className={s.fPreview}>
        <span className={s.note}>표시되는 제목</span>
        <span className={s.ptitle}>{titleText(project?.ownerName ?? myName, title || '프로젝트 이름')}</span>
      </div>
      {err && <p className={s.fErr}>{err}</p>}
      <div className={s.modalF}>
        {project &&
          (confirmDel ? (
            <>
              <span className={s.fErr} style={{ margin: 0 }}>
                업무 <span className={s.num}>{entryCount}</span>건도 함께 지워집니다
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
          {project ? '저장' : '만들기'}
        </button>
      </div>
    </WnModal>
  );
}
