import { useMemo } from 'react';
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { AppUserTrendRow } from '../../hooks/app-user-stats-api/appUserStatsTypes';
import { DashboardChartFallback } from '../dashboard/DashboardChartFallback';
import { formatCount, trendLabel } from './appUserStatsFormat';

const COLORS = { signups: '#6366f1', withdrawals: '#f43f5e', members: '#10b981' } as const;
const SERIES_LABEL: Record<string, string> = { signups: '신규 가입', withdrawals: '탈퇴', members: '회원 수' };
const AXIS_TICK = { fontSize: 11, fill: '#64748b', fontWeight: 600 };

type AppUserTrendChartProps = {
  /** 서버 순서(최신부터) 그대로 받는다. 그래프는 오래된 것부터 그린다. */
  rows: AppUserTrendRow[];
  isLoading: boolean;
  isError: boolean;
};

/** 신규 가입·탈퇴(막대, 왼쪽 축)와 회원 수(선, 오른쪽 축). */
export function AppUserTrendChart({ rows, isLoading, isError }: AppUserTrendChartProps) {
  const data = useMemo(() => [...rows].reverse().map((r) => ({ ...r, label: trendLabel(r.date) })), [rows]);

  if (isLoading) return <DashboardChartFallback variant='loading' />;
  if (isError) return <DashboardChartFallback variant='error' message='가입자 추이를 불러오지 못했습니다.' />;
  if (data.length === 0) return <DashboardChartFallback variant='empty' message='이 기간에는 가입자 데이터가 없습니다.' />;

  return (
    <ResponsiveContainer width='100%' height='100%'>
      <ComposedChart data={data} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke='#f1f5f9' />
        <XAxis dataKey='label' axisLine={false} tickLine={false} interval='preserveStartEnd' minTickGap={20} tick={AXIS_TICK} />
        <YAxis yAxisId='count' axisLine={false} tickLine={false} allowDecimals={false} tick={AXIS_TICK} width={44} />
        <YAxis
          yAxisId='members'
          orientation='right'
          axisLine={false}
          tickLine={false}
          allowDecimals={false}
          tick={{ ...AXIS_TICK, fill: COLORS.members }}
          width={52}
        />
        <Tooltip
          formatter={(value: number, name: string) => [`${formatCount(value)}명`, SERIES_LABEL[name] ?? name]}
          labelFormatter={(_label, payload) => (payload?.[0]?.payload as AppUserTrendRow | undefined)?.date ?? ''}
          contentStyle={{ borderRadius: 10, border: 'none', fontSize: 12 }}
        />
        <Legend formatter={(name: string) => SERIES_LABEL[name] ?? name} wrapperStyle={{ fontSize: 12, fontWeight: 600 }} />
        <Bar yAxisId='count' dataKey='signups' fill={COLORS.signups} radius={[4, 4, 0, 0]} maxBarSize={28} />
        <Bar yAxisId='count' dataKey='withdrawals' fill={COLORS.withdrawals} radius={[4, 4, 0, 0]} maxBarSize={28} />
        <Line yAxisId='members' type='monotone' dataKey='members' stroke={COLORS.members} strokeWidth={2} dot={false} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
