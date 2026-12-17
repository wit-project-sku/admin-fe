import { useState } from 'react';
import { X } from 'lucide-react';
import { useMemberDetail, useMembers, worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import type { WnProject } from '../../hooks/worknote-api/worknoteTypes';
import ProjectView from './ProjectView';
import TodoItem from './TodoItem';
import { useHolidayMap } from './useHolidayMap';
import { groupByDate } from './worknoteFormat';
import WnModal from './WnModal';
import { addDays, dayLabel, todayKst } from './worknoteDates';
import { Avatar, PriorityChip, Progress, ProgressBar, ProjectTitle, Range, StatusChip } from './worknoteDisplay';
import m from './MembersTab.module.css';
import s from './worknote.module.css';

/** 진행 중인 프로젝트를 앞에, 그 안에서는 끝이 가까운 순 */
const byPeriod = (list: WnProject[]) =>
  [...list].sort(
    (a, b) =>
      Number(b.status === 'IN_PROGRESS') - Number(a.status === 'IN_PROGRESS') || (a.endDate > b.endDate ? 1 : -1),
  );

/** 팀원별로 조회 — 표 + 오른쪽 패널(보기 전용). 맡은 프로젝트를 누르면 탭 이동 없이 창으로 연다. */
export default function MembersTab() {
  const today = todayKst();
  const { data, error, isLoading } = useMembers();
  const [person, setPerson] = useState<number | null>(null);
  const [pm, setPm] = useState<number | null>(null);
  const detail = useMemberDetail(person);
  const d = detail.data;
  const projOf = new Map((d?.projects ?? []).map((p) => [p.id, p]));
  const hol = useHolidayMap(addDays(today, -14), today);

  return (
    <>
      <div className={s.head}>
        <h1>팀원별로 조회</h1>
      </div>
      {error && <p className={s.errorBox}>{worknoteErrorMessage(error)}</p>}
      <table className={s.tbl}>
        <thead>
          <tr>
            <th style={{ width: 140 }}>이름</th>
            <th>진행 중인 프로젝트</th>
            <th style={{ width: 120 }}>오늘 할 일</th>
            <th style={{ width: 100 }}>놓침</th>
          </tr>
        </thead>
        <tbody>
          {isLoading && (
            <tr>
              <td colSpan={4} className={s.note}>
                불러오는 중
              </td>
            </tr>
          )}
          {data?.members.map((row) => (
            <tr
              key={row.userId}
              className={`${s.rowClick} ${person === row.userId ? s.rowSel : ''}`}
              onClick={() => setPerson(row.userId)}
            >
              <td>
                <div className={s.who}>
                  <Avatar name={row.name} />
                  {row.name}
                </div>
              </td>
              <td>
                {row.projects.length === 0 ? (
                  <span className={s.note}>진행 중인 프로젝트 없음</span>
                ) : (
                  <div className={m.pm}>
                    {byPeriod(row.projects)
                      .slice(0, 3)
                      .map((p) => (
                        <div
                          key={p.id}
                          className={m.pmR}
                          onClick={(e) => {
                            e.stopPropagation();
                            setPm(p.id);
                          }}
                        >
                          <span>
                            <PriorityChip priority={p.priority} always />
                          </span>
                          <span className={m.pmT}>{p.title}</span>
                          <ProgressBar p={p} today={today} />
                          <Progress p={p} today={today} />
                        </div>
                      ))}
                    {row.projects.length > 3 && (
                      <span className={s.note}>
                        외 <span className={s.num}>{row.projects.length - 3}</span>개
                      </span>
                    )}
                  </div>
                )}
              </td>
              <td className={s.num}>
                {row.todayTotal ? `${row.todayDone}/${row.todayTotal}` : <span className={s.note}>–</span>}
              </td>
              <td className={s.num}>
                {row.missedCount ? (
                  <span className={s.missTag}>{row.missedCount}</span>
                ) : (
                  <span className={s.note}>0</span>
                )}
              </td>
            </tr>
          ))}
          {data && data.members.length === 0 && (
            <tr>
              <td colSpan={4} className={s.note}>
                팀원이 없습니다
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {person != null && (
        <aside className={s.drawer}>
          {detail.error && <p className={s.errorBox}>{worknoteErrorMessage(detail.error)}</p>}
          {!d && !detail.error && <p className={s.empty}>불러오는 중</p>}
          {d && (
            <>
              <div className={s.drawerTop}>
                <div className={s.who}>
                  <Avatar name={d.name} />
                  <h2 className={m.name}>{d.name}</h2>
                </div>
                <button type='button' className={`${s.btn} ${s.ghost}`} onClick={() => setPerson(null)} title='닫기'>
                  <X className={s.icon} />
                </button>
              </div>
              <div className={s.dstats}>
                <div>
                  진행 중인 프로젝트
                  <b className={s.num}>{d.projects.filter((p) => p.status === 'IN_PROGRESS').length}</b>
                </div>
                <div>
                  오늘 할 일
                  <b className={s.num}>
                    {d.todayDone}/{d.todayTotal}
                  </b>
                </div>
                <div>
                  놓침<b className={`${s.num} ${d.missedCount ? s.dangerText : ''}`}>{d.missedCount}</b>
                </div>
              </div>
              <div className={m.ppH}>
                <b>맡은 프로젝트</b>
                <span className={s.num}>{d.projects.length}</span>
              </div>
              {d.projects.length === 0 && <p className={`${s.note} ${m.ppNone}`}>맡은 프로젝트가 없습니다</p>}
              {byPeriod(d.projects).map((p) => (
                <div key={p.id} className={m.pp} onClick={() => setPm(p.id)}>
                  <div className={m.ppT}>
                    <ProjectTitle p={p} />
                    <StatusChip status={p.status} />
                  </div>
                  <span className={s.note}>
                    <Range p={p} />
                  </span>
                  <span className={s.pctRow}>
                    <ProgressBar p={p} today={today} />
                    <Progress p={p} today={today} />
                  </span>
                </div>
              ))}
              <div className={m.ppH} style={{ marginTop: 24 }}>
                <b>최근 2주 할 일</b>
              </div>
              {d.recentTodos.length === 0 && <p className={s.note}>없음</p>}
              {groupByDate(d.recentTodos).map(([date, list]) => (
                <div key={date}>
                  <div className={`${s.dayH} ${date === today ? s.dayToday : ''}`}>{dayLabel(date)}</div>
                  {list.map((t) => {
                    const p = projOf.get(t.projectId);
                    return p ? (
                      <TodoItem key={t.id} todo={t} project={p} today={today} hol={hol} label={p.title} />
                    ) : null;
                  })}
                </div>
              ))}
            </>
          )}
        </aside>
      )}

      {pm != null && (
        <WnModal onClose={() => setPm(null)} wide>
          <ProjectView id={pm} today={today} onClose={() => setPm(null)} />
        </WnModal>
      )}
    </>
  );
}
