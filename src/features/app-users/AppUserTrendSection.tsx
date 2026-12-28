import { useState } from 'react';
import shared from '@commons/shared.module.css';
import FilterGroup from '@components/common/FilterGroup';
import d from '../dashboard/DashboardCommerceOverview.module.css';
import { useAppUserDaily, useAppUserMonthly } from '../../hooks/app-user-stats-api/useAppUserStats';
import { defaultDailyRange, todayKst, validateDailyRange } from './appUserStatsFormat';
import { AppUserTrendChart } from './AppUserTrendChart';
import { AppUserTrendTable } from './AppUserTrendTable';
import s from './AppUserStats.module.css';

type TrendMode = 'daily' | 'monthly';

const MODE_FILTERS: { key: TrendMode; label: string }[] = [
  { key: 'daily', label: '일별' },
  { key: 'monthly', label: '월별' },
];

/** 일별·월별 가입자 추이 — 그래프 + 표. 일별은 기간(기본 이번 달 1일~오늘)을 고른다. */
export function AppUserTrendSection() {
  const [mode, setMode] = useState<TrendMode>('daily');
  const [range, setRange] = useState(defaultDailyRange);
  const today = todayKst();
  const rangeError = validateDailyRange(range.start, range.end);

  const daily = useAppUserDaily(range.start, range.end, mode === 'daily' && rangeError == null);
  const monthly = useAppUserMonthly(mode === 'monthly');
  const active = mode === 'daily' ? daily : monthly;
  const rows = active.data ?? [];
  const isLoading = mode === 'daily' && rangeError ? false : active.isLoading;
  const isError = Boolean(active.error);

  return (
    <>
      <div className={d.chartCard} style={{ marginBottom: 20 }}>
        <div className={`${d.chartHead} ${s.trendHead}`} style={{ flexDirection: 'row' }}>
          <div>
            <span className={`${shared.cardTitle} ${d.chartEyebrow}`}>{mode === 'daily' ? 'Daily Trend' : 'Monthly Trend'}</span>
            <p className={d.chartSubtitle}>
              {mode === 'daily' ? '일별 신규 가입·탈퇴와 그날 끝 회원 수' : '월별 신규 가입·탈퇴와 그달 끝 회원 수'}
            </p>
          </div>
          <div className={s.trendTools}>
            {mode === 'daily' ? (
              <div className={shared.dateFilter}>
                <div className={shared.dateInput}>
                  <input
                    type='date'
                    aria-label='시작일'
                    value={range.start}
                    max={range.end || today}
                    onChange={(e) => setRange((r) => ({ ...r, start: e.target.value }))}
                  />
                </div>
                <span className={shared.dateSep}>~</span>
                <div className={shared.dateInput}>
                  <input
                    type='date'
                    aria-label='종료일'
                    value={range.end}
                    min={range.start || undefined}
                    max={today}
                    onChange={(e) => setRange((r) => ({ ...r, end: e.target.value }))}
                  />
                </div>
              </div>
            ) : null}
            <FilterGroup filters={MODE_FILTERS} current={mode} onFilterChange={(key) => setMode(key as TrendMode)} />
          </div>
        </div>
        {mode === 'daily' && rangeError ? (
          <div style={{ padding: '10px 20px 0' }} className={s.rangeError} role='alert'>
            {rangeError}
          </div>
        ) : null}
        <div className={s.chartBody} aria-busy={isLoading}>
          <AppUserTrendChart rows={rangeError && mode === 'daily' ? [] : rows} isLoading={isLoading} isError={isError} />
        </div>
      </div>

      <div className={shared.card}>
        <div className={shared.cardHead}>
          <span className={shared.cardTitle}>{mode === 'daily' ? '일별 상세' : '월별 상세'}</span>
        </div>
        <AppUserTrendTable
          key={`${mode}-${range.start}-${range.end}`}
          rows={rangeError && mode === 'daily' ? [] : rows}
          periodLabel={mode === 'daily' ? '날짜' : '월'}
          isLoading={isLoading}
          isError={isError}
        />
      </div>
    </>
  );
}
