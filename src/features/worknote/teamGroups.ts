import type { WnProject } from '../../hooks/worknote-api/worknoteTypes';
import { TEAM_LABEL, TEAMS, type Team } from '../../hooks/user-api/useStaffProfile';

/** 담당의 소속 팀이 없는 프로젝트 */
export const NO_TEAM = '';
/** 팀 메뉴에서 고른 것 — 전체 · 팀별로 묶기 · 팀 하나 */
export type TeamPick = { mode: 'all' } | { mode: 'group' } | { mode: 'team'; team: string };

export const teamOf = (p: WnProject) => p.ownerTeam?.trim() || NO_TEAM;
export const teamName = (t: string) => (t === NO_TEAM ? '팀 없음' : (TEAM_LABEL[t as Team] ?? t));

/** 팀 순서 — 정해진 팀(개발 · 운영 · 기획디자인) → 직접 적은 팀(가나다) → 팀 없음 */
export function sortTeams(teams: Iterable<string>): string[] {
  const rank = (t: string) => (t === NO_TEAM ? 99 : TEAMS.includes(t as Team) ? TEAMS.indexOf(t as Team) : 50);
  return [...new Set(teams)].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, 'ko'));
}

export type TeamGroup<T> = { team: string; items: T[] };
/** 팀별로 묶는다. 묶음 안의 순서는 받은 그대로 */
export function groupByTeam<T>(items: T[], projectOf: (x: T) => WnProject): TeamGroup<T>[] {
  return sortTeams(items.map((x) => teamOf(projectOf(x)))).map((team) => ({
    team,
    items: items.filter((x) => teamOf(projectOf(x)) === team),
  }));
}
