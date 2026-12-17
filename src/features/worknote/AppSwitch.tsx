import { Link, useLocation } from 'react-router-dom';
import { isStaffRole, useGetMe } from '../../hooks/auth-api/useGetMe';
import s from './AppSwitch.module.css';

/** 맨 위 줄의 관리자 웹 · 업무노트 전환 — 팀원 계정(관리자·팀원·개발자)에게만 보인다. */
export default function AppSwitch() {
  const { data: me } = useGetMe();
  const { pathname } = useLocation();
  if (!isStaffRole(me?.role)) return null;
  const inWorknote = pathname.startsWith('/worknote');
  return (
    <nav className={s.appSwitch} aria-label='화면 전환'>
      <Link to='/admin/dashboard' className={inWorknote ? '' : s.on}>
        관리자 웹
      </Link>
      <Link to='/worknote/projects' className={inWorknote ? s.on : ''}>
        업무노트
      </Link>
    </nav>
  );
}
