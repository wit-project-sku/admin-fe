import { Link, Navigate } from 'react-router-dom';
import { ArrowRight, LayoutDashboard, NotebookPen } from 'lucide-react';
import { isStaffRole, useGetMe } from '../hooks/auth-api/useGetMe';
import { longDate, todayKst } from '../features/worknote/worknoteDates';
import LogoutButton from '../components/common/LogoutButton';
import styles from './SelectPage.module.css';

/** 로그인 뒤 선택 화면 — 직원 계정만. 입점사는 고를 것이 하나라 바로 대시보드로 간다. */
export default function SelectPage() {
  const { data: me, isLoading } = useGetMe();
  if (isLoading && !me) return null;
  if (!isStaffRole(me?.role)) return <Navigate to='/admin/dashboard' replace />;
  const name = me?.name || me?.username || '';

  return (
    <div className={styles.root}>
      <div className={styles.topbar}>
        <div className={styles.brand}>
          <span className={styles.mark}>W</span>WIT 관리자
        </div>
        <span className={styles.spacer} />
        <div className={styles.account}>
          <span className={styles.avatar}>{name.slice(0, 1)}</span>
          <span>{name}</span>
        </div>
        <LogoutButton />
      </div>
      <div className={styles.wrap}>
        <h1>어디로 갈까요</h1>
        <p className={styles.sub}>{longDate(todayKst())}</p>
        <div className={styles.tiles}>
          <Link to='/admin/dashboard' className={`${styles.tile} ${styles.dark}`}>
            <span className={styles.ic}>
              <LayoutDashboard className={styles.icon} />
            </span>
            <div>
              <h2>관리자 웹</h2>
              <p>키오스크 · 위드마켓 · 기부 · 통계</p>
            </div>
            <span className={styles.go}>
              들어가기 <ArrowRight className={styles.icon} />
            </span>
          </Link>
          <Link to='/worknote/projects' className={styles.tile}>
            <span className={styles.ic}>
              <NotebookPen className={styles.icon} />
            </span>
            <div>
              <h2>업무노트</h2>
              <p>프로젝트 기간과 그날 한 일</p>
            </div>
            <span className={styles.go}>
              들어가기 <ArrowRight className={styles.icon} />
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
