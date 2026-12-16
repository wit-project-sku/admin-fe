import { useState } from 'react';
import { X } from 'lucide-react';
import { useMemberDetail, useMembers, worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import type { WnProject, WnWeekDay } from '../../hooks/worknote-api/worknoteTypes';
import ProjectView from './ProjectView';
import { groupByDate } from './worknoteFormat';
import WnModal from './WnModal';
import { dayLabel, fmtMd, todayKst } from './worknoteDates';
import { Avatar, Progress, ProjectTitle, Range, StatusChip } from './worknoteDisplay';
import m from './MembersTab.module.css';
import s from './worknote.module.css';

const wroteDays = (week: WnWeekDay[]) => week.filter((d) => d.wrote).length;

function WeekCount({ week }: { week: WnWeekDay[] }) {
  return (
    <span className={`${m.wkn} ${s.num}`}>
      {wroteDays(week)}일<span className={s.note}> / 5일</span>
    </span>
  );
}

/** 진행 중인 프로젝트를 앞에, 그 안에서는 끝이 가까운 순 */
const byPeriod = (list: WnProject[]) =>
  [...list].sort(
    (a, b) =>
      Number(b.status === 'IN_PROGRESS') - Number(a.status === 'IN_PROGRESS') || (a.endDate > b.endDate ? 1 : -1),
  );

/** 팀원별 업무 — 표 + 오른쪽 패널. 맡은 프로젝트를 누르면 탭 이동 없이 창으로 연다. */
export default function MembersTab() {
  const today = todayKst();
  const { data, error, isLoading } = useMembers();
  const [person, setPerson] = useState<number | null>(null);
  const [pm, setPm] = useState<number | null>(null);
  const detail = useMemberDetail(person);
  const d = detail.data;
  const titleOf = new Map((d?.projects ?? []).map((p) => [p.id, p]));

  return (
    <>
      <div className={s.head}>
        <h1>팀원별 업무</h1>
        {data && (
          <span className={s.note}>
            이번 주{' '}
            <span className={s.num}>
              {fmtMd(data.weekStart)} – {fmtMd(data.weekEnd)}
            </span>{' '}
            · 줄을 누르면 그 사람의 업무가, 프로젝트를 누르면 그 프로젝트가 창으로 열립니다
          </span>
        )}
      </div>
      {error && <p className={s.errorBox}>{worknoteErrorMessage(error)}</p>}
      <table className={s.tbl}>
        <thead>
          <tr>
            <th style={{ width: 140 }}>이름</th>
            <th>맡은 프로젝트 (진행 중)</th>
            <th style={{ width: 120 }}>이번 주 적은 날</th>
            <th style={{ width: 320 }}>마지막으로 적은 업무</th>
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
                  <span className={s.note}>진행 중인 맡은 프로젝트 없음</span>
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
                          <span className={m.pmT}>{p.title}</span>
                          <Progress p={p} on={today} bare />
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
              <td>
                <WeekCount week={row.week} />
              </td>
              <td>
                {row.lastEntry ? (
                  <div className={m.last}>
                    <span className={`${s.note} ${s.num}`}>{fmtMd(row.lastEntry.workDate)}</span>
                    <span className={m.lastT}>{row.lastEntry.content}</span>
                  </div>
                ) : (
                  <span className={s.note}>없음</span>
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
                  이번 주 적은 날
                  <WeekCount week={d.week} />
                </div>
                <div>
                  맡은 프로젝트 (진행 중)
                  <b className={s.num}>{d.projects.filter((p) => p.status === 'IN_PROGRESS').length}</b>
                </div>
                <div>
                  최근 7일 업무<b className={s.num}>{d.entries7Count}건</b>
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
                  <Progress p={p} on={today} bare />
                </div>
              ))}
              <div className={m.ppH} style={{ marginTop: 24 }}>
                <b>최근 업무</b>
              </div>
              {d.recentEntries.length === 0 && <p className={s.note}>아직 적은 업무가 없습니다</p>}
              {groupByDate(d.recentEntries)
                .slice(0, 7)
                .map(([date, list]) => (
                  <div key={date}>
                    <div className={s.dayH}>{dayLabel(date)}</div>
                    {list.map((e) => (
                      <div key={e.id} className={m.row}>
                        <small>{titleOf.get(e.projectId)?.title ?? ''}</small>
                        <span className={s.etx}>{e.content}</span>
                      </div>
                    ))}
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
