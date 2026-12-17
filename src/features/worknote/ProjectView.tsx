import { useState } from 'react';
import { NotebookPen, Trash2, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  useDeleteProject,
  useDeleteTodo,
  useProjectDetail,
  worknoteErrorMessage,
} from '../../hooks/worknote-api/useWorknote';
import TodoItem from './TodoItem';
import { useHolidayMap } from './useHolidayMap';
import { dayLabel, fmtMd } from './worknoteDates';
import { PriorityChip, Progress, ProgressBar, ProjectTitle } from './worknoteDisplay';
import { groupByDate, STATUS_LABEL } from './worknoteFormat';
import s from './worknote.module.css';

/**
 * 프로젝트 보기 — 프로젝트 탭 오른쪽 패널, 팀원별 조회의 창에서 같이 쓴다.
 * 내 프로젝트면 할 일 체크는 여기서도 된다. 담당 팀원이 삭제된 기록은 관리자가 지울 수 있다.
 */
export default function ProjectView({ id, today, onClose }: { id: number; today: string; onClose: () => void }) {
  const navigate = useNavigate();
  const { data, isLoading, error } = useProjectDetail(id);
  const hol = useHolidayMap(data?.project.startDate ?? today, data?.project.endDate ?? today);
  const delProject = useDeleteProject();
  const delTodo = useDeleteTodo();
  const [confirmDel, setConfirmDel] = useState(false);
  const [err, setErr] = useState('');

  if (isLoading) return <p className={s.empty}>불러오는 중</p>;
  if (error || !data) return <p className={s.errorBox}>{worknoteErrorMessage(error)}</p>;
  const { project: p, todos } = data;
  const adminDelete = p.canDelete && !p.mine;
  const done = todos.filter((t) => t.done).length;

  const removeProject = async () => {
    try {
      await delProject.mutateAsync(p.id);
      onClose();
    } catch (e) {
      setErr(worknoteErrorMessage(e));
    }
  };
  const removeTodo = async (todoId: number) => {
    if (!window.confirm('이 할 일을 삭제할까요? 되돌릴 수 없습니다.')) return;
    try {
      await delTodo.mutateAsync(todoId);
    } catch (e) {
      setErr(worknoteErrorMessage(e));
    }
  };

  return (
    <>
      <div className={s.drawerTop}>
        <span className={`${s.chip} ${s[`chipSt_${p.status}`]}`} style={{ marginLeft: 0 }}>
          {STATUS_LABEL[p.status]}
        </span>
        <PriorityChip priority={p.priority} always />
        <span className={s.spacer} />
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {p.mine && (
            <button
              type='button'
              className={s.iconBtn}
              onClick={() => navigate(`/worknote/record?project=${p.id}`)}
              title='기록 탭에서 열기'
            >
              <NotebookPen className={s.icon} />
            </button>
          )}
          {adminDelete &&
            (confirmDel ? (
              <>
                <span className={s.fErr} style={{ margin: 0 }}>
                  할 일 <span className={s.num}>{todos.length}</span>개도 함께 삭제됩니다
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
              <button type='button' className={s.iconBtn} title='기록 삭제' onClick={() => setConfirmDel(true)}>
                <Trash2 className={`${s.icon} ${s.dangerText}`} />
              </button>
            ))}
          <button type='button' className={s.iconBtn} onClick={onClose} title='닫기'>
            <X className={s.icon} />
          </button>
        </div>
      </div>
      <h2 className={s.drawerTitle}>
        <ProjectTitle p={p} withDuration={false} />
      </h2>
      <div className={s.dstats}>
        <div>
          기간
          <b className={s.num} style={{ fontSize: 13 }}>
            {fmtMd(p.startDate)} – {fmtMd(p.endDate)} · {p.businessDays}일
          </b>
        </div>
        <div>
          진행률
          <span className={s.pctRow}>
            <Progress p={p} today={today} big />
            <ProgressBar p={p} today={today} />
          </span>
        </div>
        <div>
          남은 업무일<b className={s.num}>{p.status === 'DONE' ? '–' : `${p.remainingBusinessDays}일`}</b>
        </div>
        <div>
          할 일
          <b className={s.num}>
            {done}/{todos.length}
          </b>
        </div>
      </div>
      {err && <p className={s.errorBox}>{err}</p>}
      {todos.length === 0 && <p className={s.note}>할 일이 없습니다</p>}
      {groupByDate(todos).map(([date, list]) => (
        <div key={date}>
          <div className={`${s.dayH} ${date === today ? s.dayToday : ''}`}>{dayLabel(date)}</div>
          {list.map((t) => (
            <div key={t.id} className={s.liRow}>
              <TodoItem todo={t} project={p} today={today} hol={hol} />
              {adminDelete && (
                <button
                  type='button'
                  className={s.iconBtn}
                  title='이 할 일 삭제'
                  onClick={() => removeTodo(t.id)}
                  disabled={delTodo.isPending}
                >
                  <Trash2 className={`${s.iconSm} ${s.dangerText}`} />
                </button>
              )}
            </div>
          ))}
        </div>
      ))}
    </>
  );
}
