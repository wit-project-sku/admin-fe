import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { LogOut } from 'lucide-react';
import { ME_QUERY_KEY } from '../../hooks/auth-api/useGetMe';
import { authStoreApi } from '../../stores/authStore';
import { logoutFromServer } from '../../utils/axios';
import styles from './LogoutButton.module.css';

/** 로그아웃 — 관리자 웹·업무노트 머리줄의 프로필 오른쪽에 같은 모양으로 둔다. */
export default function LogoutButton() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const logout = async () => {
    await logoutFromServer();
    authStoreApi.clearAuth();
    queryClient.removeQueries({ queryKey: ME_QUERY_KEY });
    navigate('/admin/login');
  };

  return (
    <button type='button' className={styles.logout} onClick={logout}>
      <LogOut className={styles.icon} />
      로그아웃
    </button>
  );
}
