import { Info } from 'lucide-react';
import shared from '@commons/shared.module.css';
import d from '../features/dashboard/DashboardCommerceOverview.module.css';
import ds from './DashboardPage.module.css';
import { useAppUserSummary } from '../hooks/app-user-stats-api/useAppUserStats';
import { AppUserMetrics } from '../features/app-users/AppUserMetrics';
import { AppUserTrendSection } from '../features/app-users/AppUserTrendSection';

/** WITS 앱 오버뷰 › 가입자 수 — 요약 카드 + 일별·월별 추이. */
export default function AppUserStatsPage() {
  const summary = useAppUserSummary();

  return (
    <div className={ds.dashboardShell}>
      <div className={shared.pageHeader}>
        <div>
          <h1 className={shared.pageTitle}>가입자 수</h1>
          <p className={shared.pageSubtitle}>WITS App Members</p>
        </div>
      </div>

      <div className={d.root}>
        <AppUserMetrics
          summary={summary.data}
          isLoading={summary.isLoading}
          isError={Boolean(summary.error)}
          onRetry={() => summary.refetch()}
        />
        <div style={{ marginTop: 20 }}>
          <AppUserTrendSection />
        </div>
        <div className={d.note}>
          <Info size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
          가입은 애플·구글로 처음 로그인한 때 기준(KST)입니다. 탈퇴 후 다시 가입하면 새 가입 1건, 같은 사람이 애플·구글로 각각
          로그인하면 2명으로 셉니다. 시험 계정이 포함되며 앱 설치 수와는 다릅니다.
        </div>
      </div>
    </div>
  );
}
