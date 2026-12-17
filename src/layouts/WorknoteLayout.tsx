import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ChartGantt, LogOut, NotebookPen, UserCog, Users } from 'lucide-react';
import { canManageAllUsers, ME_QUERY_KEY, useGetMe } from '../hooks/auth-api/useGetMe';
import { authStoreApi } from '../stores/authStore';
import { getRoleLabel } from '../utils/roleAccess';
import AppSwitch from '../features/worknote/AppSwitch';
import styles from './WorknoteLayout.module.css';

const tabClass = ({ isActive }: { isActive: boolean }) => (isActive ? `${styles.tab} ${styles.on}` : styles.tab);

/** 업무노트 틀 — 맨 위 줄(관리자 웹과 같은 줄) + 탭 줄. 사이드바 없음. */
export default function WorknoteLayout() {
  const { data: me } = useGetMe();
  const { pathname } = useLocation();
  const name = me?.name || me?.username || '';
  const full = pathname.startsWith('/worknote/record');
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // 관리자 웹 사이드바의 로그아웃과 같은 동작
  const logout = () => {
    authStoreApi.clearAuth();
    queryClient.removeQueries({ queryKey: ME_QUERY_KEY });
    navigate('/admin/login');
  };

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
            <div className={styles.account}>
              <span className={styles.avatar}>{name.slice(0, 1)}</span>
              <span>{name}</span>
              <span className={styles.role}>{getRoleLabel(me?.role)}</span>
            </div>
          )}
          <button type='button' className={styles.logout} onClick={logout}>
            <LogOut className={styles.icon} />
            로그아웃
          </button>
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
            팀원별 업무
          </NavLink>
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
