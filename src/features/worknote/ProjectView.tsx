import { useState } from 'react';
import { Eye, NotebookPen, Trash2, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  useDeleteEntry,
  useDeleteProject,
  useProjectDetail,
  worknoteErrorMessage,
} from '../../hooks/worknote-api/useWorknote';
import { dayLabel, fmtMd } from './worknoteDates';
import { groupByDate } from './worknoteFormat';
import { Progress, ProjectTitle, StatusChip } from './worknoteDisplay';
import s from './worknote.module.css';

/**
 * 프로젝트 보기 전용 — 프로젝트 탭 오른쪽 패널, 팀원별로 조회의 창에서 같이 쓴다.
 * 담당 팀원이 삭제된 기록은 관리자가 여기서 프로젝트째 또는 업무 한 건씩 지울 수 있다(수정은 안 됨).
 */
export default function ProjectView({ id, today, onClose }: { id: number; today: string; onClose: () => void }) {
  const navigate = useNavigate();
  const { data, isLoading, error } = useProjectDetail(id);
  const delProject = useDeleteProject();
  const delEntry = useDeleteEntry();
  const [confirmDel, setConfirmDel] = useState(false);
  const [err, setErr] = useState('');

  if (isLoading) return <p className={s.empty}>불러오는 중</p>;
  if (error || !data) return <p className={s.errorBox}>{worknoteErrorMessage(error)}</p>;
  const { project: p, entries } = data;
  // 남의 기록을 지울 수 있는 경우 = 담당이 삭제됐고 내가 관리자
  const adminDelete = p.canDelete && !p.mine;

  const removeProject = async () => {
    try {
      await delProject.mutateAsync(p.id);
      onClose();
    } catch (e) {
      setErr(worknoteErrorMessage(e));
    }
  };
  const removeEntry = async (entryId: number) => {
    if (!window.confirm('이 업무를 삭제할까요? 되돌릴 수 없습니다.')) return;
    try {
      await delEntry.mutateAsync(entryId);
    } catch (e) {
      setErr(worknoteErrorMessage(e));
    }
  };

  return (
    <>
      <div className={s.drawerTop}>
        <span className={`${s.note} ${s.viewOnly}`}>
          <Eye className={s.iconSm} /> 보기 전용
        </span>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {p.mine && (
            <button type='button' className={s.btn} onClick={() => navigate(`/worknote/record?project=${p.id}`)}>
              <NotebookPen className={s.icon} />
              기록 탭에서 열기
            </button>
          )}
          {adminDelete &&
            (confirmDel ? (
              <>
                <span className={s.fErr} style={{ margin: 0 }}>
                  업무 <span className={s.num}>{data.entryCount}</span>건도 함께 삭제됩니다
                </span>
                <button type='button' className={s.btn} onClick={() => setConfirmDel(false)}>
                  취소
                </button>
                <button
                  type='button'
                  className={`${s.btn} ${s.danger}`}
                  onClick={removeProject}
                  disabled={delProject.isPending}
                >
                  삭제
                </button>
              </>
            ) : (
              <button type='button' className={`${s.btn} ${s.ghost} ${s.dangerText}`} onClick={() => setConfirmDel(true)}>
                <Trash2 className={s.icon} />
                기록 삭제
              </button>
            ))}
          <button type='button' className={`${s.btn} ${s.ghost}`} onClick={onClose} title='닫기'>
            <X className={s.icon} />
          </button>
        </div>
      </div>
      <h2 className={s.drawerTitle}>
        <ProjectTitle p={p} />
        <StatusChip status={p.status} />
      </h2>
      <div className={s.dstats}>
        <div>
          기간
          <b className={s.num} style={{ fontSize: 13 }}>
            {fmtMd(p.startDate)} – {fmtMd(p.endDate)}
          </b>
        </div>
        <div>
          진행도
          <Progress p={p} on={today} bare big />
        </div>
        <div>
          최근 7일 중 적은 날<b className={s.num}>{data.wroteDays7}일</b>
        </div>
        <div>
          업무<b className={s.num}>{data.entryCount}건</b>
        </div>
      </div>
      {err && <p className={s.errorBox}>{err}</p>}
      {entries.length === 0 && <p className={s.note}>아직 적힌 업무가 없습니다</p>}
      {groupByDate(entries).map(([date, list]) => (
        <div key={date}>
          <div className={s.dayH}>{dayLabel(date)}</div>
          {list.map((e) => (
            <div key={e.id} className={`${s.li} ${s.liRow}`}>
              <span className={s.etx}>{e.content}</span>
              {adminDelete && (
                <button
                  type='button'
                  className={`${s.act} ${s.dangerText}`}
                  title='이 업무 삭제'
                  onClick={() => removeEntry(e.id)}
                  disabled={delEntry.isPending}
                >
                  <Trash2 className={s.iconSm} />
                  <span>삭제</span>
                </button>
              )}
            </div>
          ))}
        </div>
      ))}
    </>
  );
}
