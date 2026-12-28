import type { ReactNode } from 'react';
import { AlertTriangle, CalendarDays, RefreshCw, UserCheck, UserPlus, Users } from 'lucide-react';
import shared from '@commons/shared.module.css';
import s from '../dashboard/DashboardCommerceOverview.module.css';
import type { AppUserSummary } from '../../hooks/app-user-stats-api/appUserStatsTypes';
import { formatCount } from './appUserStatsFormat';

type MetricCardProps = {
  icon: ReactNode;
  iconBg: string;
  label: string;
  value?: number;
  sub?: string;
  isLoading: boolean;
  isError: boolean;
};

function MetricCard({ icon, iconBg, label, value, sub, isLoading, isError }: MetricCardProps) {
  return (
    <div className={s.metricCard}>
      <div className={s.metricTop}>
        <div className={s.metricIcon} style={{ background: iconBg }}>
          {icon}
        </div>
      </div>
      <div className={s.metricLabel}>{label}</div>
      <div className={s.metricValue}>
        {isLoading ? (
          <span className={shared.skeletonLine} style={{ maxWidth: 120, height: 22 }} aria-label='로딩 중' />
        ) : isError || value == null ? (
          <span className={s.metricError}>
            <AlertTriangle size={14} /> 불러오기 실패
          </span>
        ) : (
          <>
            {formatCount(value)}
            <span className={s.metricUnit}>명</span>
          </>
        )}
      </div>
      {sub && !isLoading && !isError ? (
        <div className={s.metricLabel} style={{ marginTop: 6 }}>
          {sub}
        </div>
      ) : null}
    </div>
  );
}

type AppUserMetricsProps = {
  summary?: AppUserSummary;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
};

/** 가입자 수 요약 — 현재 회원 · 누적 가입 · 오늘 가입 · 이번 달 가입. */
export function AppUserMetrics({ summary, isLoading, isError, onRetry }: AppUserMetricsProps) {
  const state = { isLoading, isError };
  return (
    <>
      <section className={s.metricsGrid} aria-label='가입자 수 요약' aria-busy={isLoading}>
        <MetricCard
          icon={<Users size={18} strokeWidth={2} aria-hidden />}
          iconBg='linear-gradient(145deg, #6366f1, #4f46e5)'
          label='현재 회원'
          value={summary?.currentMembers}
          sub={summary && `애플 ${formatCount(summary.appleMembers)} · 구글 ${formatCount(summary.googleMembers)}`}
          {...state}
        />
        <MetricCard
          icon={<UserPlus size={18} strokeWidth={2} aria-hidden />}
          iconBg='linear-gradient(145deg, #10b981, #059669)'
          label='누적 가입'
          value={summary?.totalSignups}
          sub={summary && `누적 탈퇴 ${formatCount(summary.totalWithdrawals)}명`}
          {...state}
        />
        <MetricCard
          icon={<UserCheck size={18} strokeWidth={2} aria-hidden />}
          iconBg='linear-gradient(145deg, #f59e0b, #d97706)'
          label='오늘 가입'
          value={summary?.todaySignups}
          sub={summary && `어제 ${formatCount(summary.yesterdaySignups)}명`}
          {...state}
        />
        <MetricCard
          icon={<CalendarDays size={18} strokeWidth={2} aria-hidden />}
          iconBg='linear-gradient(145deg, #f43f5e, #e11d48)'
          label='이번 달 가입'
          value={summary?.monthlySignups}
          sub={summary && `지난달 ${formatCount(summary.lastMonthSignups)}명`}
          {...state}
        />
      </section>

      {isError ? (
        <div className={s.errorBanner} role='alert'>
          <span>
            <AlertTriangle size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />
            가입자 수 요약을 불러오지 못했습니다.
          </span>
          <button type='button' className={s.retryBtn} onClick={onRetry}>
            <RefreshCw size={12} style={{ marginRight: 4, verticalAlign: '-2px' }} />
            다시 시도
          </button>
        </div>
      ) : null}
    </>
  );
}
