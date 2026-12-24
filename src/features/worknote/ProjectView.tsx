import { useState } from 'react';
import { NotebookPen, Pencil, Trash2, X } from 'lucide-react';
import { useGetMe } from '../../hooks/auth-api/useGetMe';
import EntryItem from './EntryItem';
import ProjectFormModal from './ProjectFormModal';
import { useNavigate } from 'react-router-dom';
import {
  useDeleteEntry,
  useDeleteProject,
  useProjectDetail,
  worknoteErrorMessage,
} from '../../hooks/worknote-api/useWorknote';
import { dayLabel, fmtMd } from './worknoteDates';
import { PriorityChip, Progress, ProgressBar, ProjectTitle } from './worknoteDisplay';
import { groupByDate, STATUS_LABEL } from './worknoteFormat';
import { Participants } from './PeoplePicker';
import s from './worknote.module.css';

/**
 * 프로젝트 보기 — 프로젝트 탭 오른쪽 패널, 팀원별 조회의 창에서 같이 쓴다.
 * 보기 전용. 담당 팀원이 삭제된 기록은 관리자가 지울 수 있다.
 */
export default function ProjectView({ id, today, onClose }: { id: number; today: string; onClose: () => void }) {
  const navigate = useNavigate();
  const { data, isLoading, error } = useProjectDetail(id);
  const delProject = useDeleteProject();
  const delEntry = useDeleteEntry();
  const [confirmDel, setConfirmDel] = useState(false);
  const [err, setErr] = useState('');
  const [periodEdit, setPeriodEdit] = useState(false);
  const { data: me } = useGetMe();

  if (isLoading) return <p className={s.empty}>불러오는 중</p>;
  if (error || !data) return <p className={s.errorBox}>{worknoteErrorMessage(error)}</p>;
  const { project: p, entries, periodChanges = [] } = data;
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
    if (!window.confirm('이 기록을 삭제할까요? 되돌릴 수 없습니다.')) return;
    try {
      await delEntry.mutateAsync(entryId);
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
        <PriorityChip priority={p.priority} scheduleItem={p.scheduleItem} />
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
          {/* 최고관리자 — 남의 프로젝트도 이름·기간·우선순위를 고친다 */}
          {!p.mine && p.canEdit && (
            <button type='button' className={s.btn} onClick={() => setPeriodEdit(true)}>
              <Pencil className={s.iconSm} />
              수정
            </button>
          )}
          {adminDelete &&
            (confirmDel ? (
              <>
                <span className={s.fErr} style={{ margin: 0 }}>
                  기록 <span className={s.num}>{entries.length}</span>건도 함께 삭제됩니다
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
        {/* 지연·조기 완료는 제목 옆 라벨로 보인다 — 여기엔 날짜만 */}
        {p.status === 'DONE' ? (
          <div>
            완료<b className={s.num}>{p.doneOn ? fmtMd(p.doneOn) : '–'}</b>
          </div>
        ) : (
          p.status === 'IN_PROGRESS' &&
          p.delayDays === 0 && (
            <div>
              남은 업무일<b className={s.num}>{p.remainingBusinessDays}일</b>
            </div>
          )
        )}
        <div>
          업무 기록<b className={s.num}>{entries.length}건</b>
        </div>
      </div>
      <Participants
        ownerName={p.ownerName}
        ownerTitleName={p.titleName}
        members={p.members ?? []}
        assignedByName={p.assignedByName}
      />
      {periodChanges.length > 0 && (
        <div className={s.history}>
          <span className={s.historyH}>기간 변경 이력</span>
          {periodChanges.map((c, i) => (
            <div key={i} className={`${s.historyRow} ${s.num}`}>
              <span>{fmtMd(c.changedOn)}</span>
              <span>{c.changedBy}</span>
              <span>
                {fmtMd(c.fromStart)} – {fmtMd(c.fromEnd)} →{' '}
                <b>
                  {fmtMd(c.toStart)} – {fmtMd(c.toEnd)}
                </b>
              </span>
            </div>
          ))}
        </div>
      )}
      {err && <p className={s.errorBox}>{err}</p>}
      {entries.length === 0 && <p className={s.note}>적은 기록이 없습니다</p>}
      {groupByDate(entries).map(([date, list]) => (
        <div key={date}>
          <div className={`${s.dayH} ${date === today ? s.dayToday : ''}`}>{dayLabel(date)}</div>
          {list.map((e) =>
            !p.mine && p.canEdit ? (
              <EntryItem key={e.id} entry={e} editable deletable={false} />
            ) : (
              <div key={e.id} className={`${s.li} ${s.liRow}`}>
                <span className={s.etx}>{e.content}</span>
                {adminDelete && (
                  <button
                    type='button'
                    className={s.iconBtn}
                    title='이 기록 삭제'
                    onClick={() => removeEntry(e.id)}
                    disabled={delEntry.isPending}
                  >
                    <Trash2 className={`${s.iconSm} ${s.dangerText}`} />
                  </button>
                )}
              </div>
            ),
          )}
        </div>
      ))}
      {periodEdit && (
        <ProjectFormModal project={p} myName={me?.name ?? ''} today={today} onClose={() => setPeriodEdit(false)} />
      )}
    </>
  );
}
