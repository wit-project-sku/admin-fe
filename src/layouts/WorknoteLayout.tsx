import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { ArrowUpRight, BookOpen, ChartGantt, NotebookPen, UserCog, Users } from 'lucide-react';
import { canManageAllUsers, useGetMe } from '../hooks/auth-api/useGetMe';
import LogoutButton from '../components/common/LogoutButton';
import { getRoleLabel } from '../utils/roleAccess';
import AppSwitch from '../features/worknote/AppSwitch';
import styles from './WorknoteLayout.module.css';

/** 연구자 노트 — 연구노트 파일을 모아 둔 구글 드라이브 폴더(공유받은 계정만 열린다) */
const RESEARCH_NOTE_URL = 'https://drive.google.com/drive/u/0/folders/1ZFBGL78qU8YQHxHQe88WrEXn356I-eX5';

const tabClass = ({ isActive }: { isActive: boolean }) => (isActive ? `${styles.tab} ${styles.on}` : styles.tab);

/** 업무노트 틀 — 맨 위 줄(관리자 웹과 같은 줄) + 탭 줄. 사이드바 없음. */
export default function WorknoteLayout() {
  const { data: me } = useGetMe();
  const { pathname } = useLocation();
  const name = me?.name || me?.username || '';
  const full = pathname.startsWith('/worknote/record');

  return (
    <div className={styles.root}>
      <div className={styles.sticky}>
        <header className={styles.topbar}>
          <div className={styles.brand}>
            <span className={styles.mark}>W</span>WIT 관리자
          </div>
          <AppSwitch />
          <span className={styles.spacer} />
          {name && (
            <NavLink
              to='/worknote/me'
              className={({ isActive }) => `${styles.account} ${isActive ? styles.accountOn : ''}`}
              title='마이페이지'
            >
              <span className={styles.avatar}>{name.slice(0, 1)}</span>
              <span>{name}</span>
              <span className={styles.role}>{getRoleLabel(me?.role)}</span>
            </NavLink>
          )}
          <LogoutButton />
        </header>
        <nav className={styles.tabs}>
          <NavLink to='/worknote/projects' className={tabClass}>
            <ChartGantt className={styles.icon} />
            프로젝트
          </NavLink>
          <NavLink to='/worknote/record' className={tabClass}>
            <NotebookPen className={styles.icon} />
            기록
          </NavLink>
          <NavLink to='/worknote/members' className={tabClass}>
            <Users className={styles.icon} />
            팀원별로 조회
          </NavLink>
          <a href={RESEARCH_NOTE_URL} target='_blank' rel='noopener noreferrer' className={styles.tab}>
            <BookOpen className={styles.icon} />
            연구자 노트
            <ArrowUpRight className={styles.ext} aria-label='새 창' />
          </a>
          {canManageAllUsers(me?.role) && (
            <NavLink to='/worknote/accounts' className={(a) => `${tabClass(a)} ${styles.end}`}>
              <UserCog className={styles.icon} />
              팀원 계정
            </NavLink>
          )}
        </nav>
      </div>
      <main className={full ? styles.mainFull : styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
