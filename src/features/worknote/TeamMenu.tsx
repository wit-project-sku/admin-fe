import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { WnProject } from '../../hooks/worknote-api/worknoteTypes';
import { TEAMS } from '../../hooks/user-api/useStaffProfile';
import { sortTeams, teamName, teamOf, type TeamPick } from './teamGroups';
import p from './ProjectsTab.module.css';
import s from './worknote.module.css';

/** 팀 고르기 — 전체 · 팀별로 묶기 · 팀 하나. 보기 메뉴(ViewMenu)와 같은 모양 */
export default function TeamMenu({
  pick,
  projects,
  canGroup,
  onPick,
}: {
  pick: TeamPick;
  /** 지금 기간의 프로젝트(팀으로 거르기 전) — 팀 목록과 개수에 쓴다 */
  projects: WnProject[];
  /** 묶기는 일·주 보기에서만 */
  canGroup: boolean;
  onPick: (t: TeamPick) => void;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onDown = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onDown);
    };
  }, []);

  const teams = sortTeams([...TEAMS, ...projects.map(teamOf), ...(pick.mode === 'team' ? [pick.team] : [])]);
  const grouped = pick.mode === 'group' && canGroup;
  const label = pick.mode === 'team' ? teamName(pick.team) : grouped ? '팀별로 묶기' : '전체 팀';
  const choose = (t: TeamPick) => {
    onPick(t);
    setOpen(false);
  };
  const row = (key: string, on: boolean, text: string, note: string | number, t: TeamPick, disabled = false) => (
    <button
      key={key}
      type='button'
      role='menuitemradio'
      aria-checked={on}
      disabled={disabled}
      className={on ? p.vmOn : ''}
      onClick={() => choose(t)}
    >
      <span>{text}</span>
      <span className={`${p.tmN} ${s.num}`}>{note}</span>
    </button>
  );

  return (
    <div className={p.vm} ref={box}>
      <button
        type='button'
        className={`${s.btn} ${p.tmBtn}`}
        aria-haspopup='menu'
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {label}
        <ChevronDown className={s.icon} />
      </button>
      {open && (
        <div className={`${p.vmMenu} ${p.tmMenu}`} role='menu'>
          {row('all', pick.mode === 'all' || (pick.mode === 'group' && !canGroup), '전체 팀', projects.length, {
            mode: 'all',
          })}
          {row('group', grouped, '팀별로 묶기', canGroup ? '' : '일·주 보기', { mode: 'group' }, !canGroup)}
          <hr />
          {teams.map((t) =>
            row(
              `t-${t}`,
              pick.mode === 'team' && pick.team === t,
              teamName(t),
              projects.filter((x) => teamOf(x) === t).length,
              { mode: 'team', team: t },
            ),
          )}
        </div>
      )}
    </div>
  );
}
