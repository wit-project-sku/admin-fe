import { useMemo } from 'react';
import { statsSinceLabel } from '@/utils/statsSince';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import shared from '@commons/shared.module.css';
import s from '@pages/DashboardPage.module.css';
import { DashboardChartFallback } from './DashboardChartFallback';
import { DashboardPopularOutfits } from './DashboardPopularOutfits';
import { DashboardStatCard } from './DashboardStatCard';
import { DashboardTodayShootBreakdownCard } from './DashboardTodayShootBreakdownCard';
import { DashboardWeekdayAxisTick } from './DashboardWeekdayAxisTick';
import { resolveYesterdayTotal, type ShootingSummary } from './dashboardSummary';
import type { DashboardPieSlice, NormalizedWeeklyStats } from '@/utils/weeklyStatsNormalize';
import { StatsChannelSwitch } from '@commons/StatsChannelSwitch';
import { useStatsChannel } from '@/stores/statsChannelStore';
import { useGetFootfallDaily } from '@/hooks/footfall-api/useGetFootfallDaily';
import { getLocalTodayYmd } from '@/utils/dateUtils';

type DashboardOverviewProps = {
  summary: ShootingSummary | null;
  weekly: NormalizedWeeklyStats;
  weeklyPieSlices: DashboardPieSlice[];
  weeklyLoading: boolean;
  weeklyError: boolean;
  onDrillToday: () => void;
  onDrillMonthly: () => void;
};

/**
 * Headline shooting counts (`today` / `monthly` / `grand`) are taken from
 * `/admin/stats/summary` when it is present so they match drilldown kiosk totals
 * from the same payload. `/admin/stats/total` supplies `weeklyTrend`, `marketShare`,
 * 오늘 클릭 분해(`todayMainCameraClicks` 등), and fallback totals when summary is unavailable.
 */
function shootingTotalPreferSummary(
  summary: ShootingSummary | null,
  field: 'todayTotal' | 'monthlyTotal' | 'grandTotal',
  weeklyFallback: number,
): number {
  if (summary != null) {
    const v = summary[field];
    if (typeof v === 'number' && Number.isFinite(v)) return v;
  }
  return typeof weeklyFallback === 'number' && Number.isFinite(weeklyFallback) ? weeklyFallback : 0;
}

/** today(YYYY-MM-DD) 기준 n일 전 날짜(YYYY-MM-DD, 로컬 달력). */
function localYmdDaysAgo(today: string, days: number): string {
  const d = new Date(`${today}T00:00:00`);
  d.setDate(d.getDate() - days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 유동인구 일별 응답(PageResponse, BaseResponse 래핑 여부 무관)에서 날짜 → 일 합계. 없는 날은 0. */
function footfallTotalOf(raw: unknown, date: string): number {
  const root = (raw as { data?: unknown } | undefined)?.data ?? raw;
  const content = (root as { content?: unknown } | undefined)?.content;
  if (!Array.isArray(content)) return 0;
  const row = content.find((r) => (r as { date?: string } | null)?.date === date) as { dailyTotal?: unknown } | undefined;
  const n = Number(row?.dailyTotal ?? 0);
  return Number.isFinite(n) ? n : 0;
}

export function DashboardOverview({
  summary,
  weekly,
  weeklyPieSlices,
  weeklyLoading,
  weeklyError,
  onDrillToday,
  onDrillMonthly,
}: DashboardOverviewProps) {
  const channel = useStatsChannel();
  const lineData = weekly.weeklyTrend;
  const todayVal = shootingTotalPreferSummary(summary, 'todayTotal', weekly.todayTotal);
  const todayShootAbandonCount = Math.max(0, weekly.todayMainCameraClicks - weekly.todayTotal);
  const monthlyVal = shootingTotalPreferSummary(summary, 'monthlyTotal', weekly.monthlyTotal);
  const grandVal = shootingTotalPreferSummary(summary, 'grandTotal', weekly.grandTotal);
  const totalOutfitCount = summary?.totalOutfitCount ?? 0;

  const lastMonthTotal = summary?.lastMonthTotal ?? 0;
  const yesterdayTotal = resolveYesterdayTotal(summary, weekly.weeklyTrend);
  const todayHasTrendBadge = yesterdayTotal !== null;
  const todayTrendDiff = todayHasTrendBadge ? todayVal - (yesterdayTotal as number) : 0;
  const monthlyHasTrendBadge = summary != null;
  const monthlyTrendDiff = monthlyVal - lastMonthTotal;

  // 어제 유동인구 — 그저께~어제를 한 번에 받아 전날과 비교한다(행이 없는 날 = 0).
  //   오늘 날짜를 렌더마다 다시 읽어, 자정을 넘겨 열어 둔 대시보드도 다음 날로 넘어간다.
  const todayYmd = getLocalTodayYmd();
  const footfallYesterday = useMemo(() => localYmdDaysAgo(todayYmd, 1), [todayYmd]);
  const footfallDayBefore = useMemo(() => localYmdDaysAgo(todayYmd, 2), [todayYmd]);
  const { data: footfallData } = useGetFootfallDaily(footfallDayBefore, footfallYesterday, { pageSize: 2 });
  const footfallVal = footfallTotalOf(footfallData, footfallYesterday);
  const footfallDiff = footfallVal - footfallTotalOf(footfallData, footfallDayBefore);
  const footfallSubHint = `전날 대비 ${footfallDiff > 0 ? '+' : footfallDiff < 0 ? '−' : ''}${Math.abs(footfallDiff).toLocaleString()}명`;

  const lineChartBody =
    weeklyLoading ? (
      <DashboardChartFallback variant='loading' />
    ) : weeklyError ? (
      <DashboardChartFallback variant='error' />
    ) : lineData.length === 0 ? (
      <DashboardChartFallback variant='empty' message='주간 추세 데이터가 없습니다.' />
    ) : (
      <ResponsiveContainer width='100%' height='100%'>
        <LineChart data={lineData} margin={{ top: 8, right: 16, left: -20, bottom: 4 }}>
          <CartesianGrid vertical={false} stroke='#f1f5f9' />
          <XAxis dataKey='day' axisLine={false} tickLine={false} tick={(p) => <DashboardWeekdayAxisTick {...p} />} />
          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#94a3b8', fontWeight: 700 }} />
          <Tooltip
            contentStyle={{
              borderRadius: 10,
              border: 'none',
              boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
              fontSize: 11,
            }}
            formatter={(v) => [`${v}건`]}
          />
          <Line
            type='monotone'
            dataKey='lastWeek'
            stroke='#fbbf24'
            strokeWidth={2}
            strokeDasharray='5 4'
            dot={false}
            name='지난주'
          />
          <Line
            type='monotone'
            dataKey='thisWeek'
            stroke='#3b82f6'
            strokeWidth={3.5}
            dot={{ r: 4, fill: '#3b82f6', stroke: 'white', strokeWidth: 2 }}
            activeDot={{ r: 6 }}
            name='금주'
          />
        </LineChart>
      </ResponsiveContainer>
    );

  const pieChartBody =
    weeklyLoading ? (
      <DashboardChartFallback variant='loading' />
    ) : weeklyError ? (
      <DashboardChartFallback variant='error' />
    ) : weeklyPieSlices.length === 0 ? (
      <DashboardChartFallback variant='empty' message='지점 점유 데이터가 없습니다.' />
    ) : (
      <ResponsiveContainer width='100%' height='100%'>
        <PieChart>
          <Pie
            data={weeklyPieSlices}
            cx='50%'
            cy='45%'
            innerRadius={52}
            outerRadius={72}
            paddingAngle={4}
            dataKey='value'
            label={({ percent }) => `${(percent * 100).toFixed(1)}%`}
          >
            {weeklyPieSlices.map((e, i) => (
              <Cell key={i} fill={e.color} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value, _name, item) => {
              const row = item?.payload as { count?: number } | undefined;
              const count = typeof row?.count === 'number' ? row.count : Number(value);
              return `${count.toLocaleString()}건`;
            }}
          />
          <Legend
            verticalAlign='bottom'
            iconType='circle'
            iconSize={7}
            wrapperStyle={{ fontSize: 10, fontWeight: 700, color: '#64748b' }}
          />
        </PieChart>
      </ResponsiveContainer>
    );

  return (
    <div>
      <div className={shared.pageHeader}>
        <div>
          <h1 className={shared.pageTitle}>실시간 운영 대시보드</h1>
          <p className={shared.pageSubtitle}>Wit AR Service Insights</p>
        </div>
        <StatsChannelSwitch />
      </div>

      <div className={s.statsGrid}>
        <DashboardStatCard
          title='오늘 촬영 수'
          value={todayVal}
          color='#f59e0b'
          icon={
            <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='white' strokeWidth='2.5'>
              <polygon points='13 2 3 14 12 14 11 22 21 10 12 10 13 2' />
            </svg>
          }
          hasTrendBadge={todayHasTrendBadge}
          trendDiff={todayTrendDiff}
          onClick={onDrillToday}
        />
        <DashboardStatCard
          title='이번 달 촬영'
          value={monthlyVal}
          color='#a855f7'
          icon={
            <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='white' strokeWidth='2.5'>
              <path d='M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2' />
              <circle cx='9' cy='7' r='4' />
              <path d='M23 21v-2a4 4 0 0 0-3-3.87' />
              <path d='M16 3.13a4 4 0 0 1 0 7.75' />
            </svg>
          }
          hasTrendBadge={monthlyHasTrendBadge}
          trendDiff={monthlyTrendDiff}
          onClick={onDrillMonthly}
        />
        <DashboardStatCard
          title='총 누적 촬영'
          value={grandVal}
          color='#3b82f6'
          subHint={statsSinceLabel()}
          icon={
            <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='white' strokeWidth='2.5'>
              <path d='M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z' />
              <circle cx='12' cy='13' r='4' />
            </svg>
          }
        />
        <DashboardStatCard
          title='의상 종류'
          value={totalOutfitCount}
          unit='종'
          color='#ec4899'
          icon={
            <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='white' strokeWidth='2.5'>
              <path d='M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.57a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.57a2 2 0 0 0-1.34-2.23z' />
            </svg>
          }
          onClick={() => {
            window.location.hash = '#/admin/outfits';
          }}
        />
        <DashboardStatCard
          title='어제 유동인구'
          value={footfallVal}
          unit='명'
          color='#14b8a6'
          subHint={footfallSubHint}
          icon={
            <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='white' strokeWidth='2.5'>
              <circle cx='12' cy='5' r='2' />
              <path d='M12 8v6m0 0-3 7m3-7 3 7M8 11h8' />
            </svg>
          }
        />
      </div>

      {/* 버튼 터치는 키오스크 화면에만 있다 — 앱만 볼 때는 숨기고,
          전체일 때는 '촬영 포기'(= 키오스크 터치 − 촬영)가 앱 촬영까지 빼 버려 틀리므로 뺀다. */}
      {channel !== 'APP' ? (
        <div className={s.todayShootBreakdownWrap}>
          <DashboardTodayShootBreakdownCard
            loading={weeklyLoading}
            error={weeklyError}
            items={[
              { label: '메인 카메라 버튼 터치', value: weekly.todayMainCameraClicks },
              { label: '혼자찍기 버튼 터치', value: weekly.todaySoloClicks },
              { label: '같이찍기 버튼 터치', value: weekly.todayTogetherClicks },
              ...(channel === 'KIOSK' ? [{ label: '촬영 포기 횟수', value: todayShootAbandonCount }] : []),
            ]}
          />
        </div>
      ) : null}

      <div className={s.chartsGrid}>
        <div className={`${shared.card} ${s.lineChartCard}`}>
          <div className={shared.cardHead}>
            <span className={shared.cardTitle} style={{ textTransform: 'uppercase', letterSpacing: '0.07em' }}>
              Weekly Trend
            </span>
            <div className={s.chartLegend}>
              <div className={s.legendItem}>
                <div className={s.legendLine} style={{ background: '#3b82f6' }} />
                <span>This Week</span>
              </div>
              <div className={s.legendItem}>
                <div className={s.legendDash} />
                <span>Last Week</span>
              </div>
            </div>
          </div>
          <div className={s.chartArea}>{lineChartBody}</div>
        </div>

        <div className={`${shared.card} ${s.pieChartCard}`}>
          <div className={shared.cardHead}>
            <span className={s.pieLabel}>Monthly Market Share</span>
          </div>
          <div className={s.chartArea}>{pieChartBody}</div>
        </div>
      </div>

      <DashboardPopularOutfits />
    </div>
  );
}
