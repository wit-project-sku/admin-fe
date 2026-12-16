import { Eye, NotebookPen, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useProjectDetail, worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import { dayLabel, fmtMd } from './worknoteDates';
import { groupByDate } from './worknoteFormat';
import { Progress, ProjectTitle, StatusChip } from './worknoteDisplay';
import s from './worknote.module.css';

/** 프로젝트 보기 전용 — 프로젝트 탭 오른쪽 패널, 팀원별 업무의 창에서 같이 쓴다. */
export default function ProjectView({ id, today, onClose }: { id: number; today: string; onClose: () => void }) {
  const navigate = useNavigate();
  const { data, isLoading, error } = useProjectDetail(id);

  if (isLoading) return <p className={s.empty}>불러오는 중</p>;
  if (error || !data) return <p className={s.errorBox}>{worknoteErrorMessage(error)}</p>;
  const { project: p, entries } = data;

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
      {entries.length === 0 && <p className={s.note}>아직 적힌 업무가 없습니다</p>}
      {groupByDate(entries).map(([date, list]) => (
        <div key={date}>
          <div className={s.dayH}>{dayLabel(date)}</div>
          {list.map((e) => (
            <div key={e.id} className={s.li}>
              <span className={s.etx}>{e.content}</span>
            </div>
          ))}
        </div>
      ))}
    </>
  );
}
