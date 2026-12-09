import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DailyShootingReportPanel } from '../features/reports/DailyShootingReportPanel';
import { MonthlyShootingReportTable } from '../features/reports/MonthlyShootingReportTable';
import { OutfitRankingTabPanel } from '../features/reports/OutfitRankingTabPanel';
import { OutfitStatsTabPanel } from '../features/reports/OutfitStatsTabPanel';
import { ReportPageHeader } from '../features/reports/ReportPageHeader';
import { ReportTabBar } from '../features/reports/ReportTabBar';
import type { ReportTab } from '../features/reports/reportTypes';
import {
  downloadDailyShootingXlsx,
  downloadMonthlyShootingXlsx,
} from '../features/reports/shootingReportExports';
import {
  downloadFootfallDailyXlsx,
  downloadFootfallMonthlyXlsx,
} from '../features/reports/footfallReportExports';
import { useFootfallDailyReport } from '../features/reports/useFootfallDailyReport';
import { useFootfallMonthlyReport } from '../features/reports/useFootfallMonthlyReport';
import { useDailyShootingReport } from '../features/reports/useDailyShootingReport';
import { useMonthlyShootingReport } from '../features/reports/useMonthlyShootingReport';
import { useOutfitReportFilters } from '../features/reports/useOutfitReportFilters';

/** 유동인구 표 아래 안내 문구. */
const FOOTFALL_NOTE =
  '유동인구 = 카메라 앞을 지나간 횟수입니다. 같은 사람이 되돌아가면 2번 셉니다. 카메라를 못 쓴 시간(촬영 중·PC 꺼짐)은 0으로 들어갑니다.';
const FOOTFALL_NOTE_STYLE = { margin: '12px 4px 0', fontSize: 12, color: 'var(--text-muted)' } as const;

function tabFromSearch(searchParams: URLSearchParams): ReportTab | null {
  const t = searchParams.get('tab');
  if (t === 'monthly' || t === 'daily' || t === 'ranking' || t === 'stats') return t;
  if (t === 'footfall-monthly' || t === 'footfall-daily') return t;
  return null;
}

export default function ReportsPage() {
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<ReportTab>(() => tabFromSearch(searchParams) ?? 'monthly');

  useEffect(() => {
    const next = tabFromSearch(searchParams);
    if (next != null) setTab(next);
  }, [searchParams]);

  const monthly = useMonthlyShootingReport(tab === 'monthly');
  const daily = useDailyShootingReport(tab === 'daily');
  const footfallMonthly = useFootfallMonthlyReport(tab === 'footfall-monthly');
  const footfallDaily = useFootfallDailyReport(tab === 'footfall-daily');
  const outfitFilters = useOutfitReportFilters();

  // 엑셀 추출은 현재 페이지가 아니라 조회된 '전체' 데이터를 서버에서 다시 받아오므로 비동기 + 진행상태 관리.
  const [isExporting, setIsExporting] = useState(false);

  const handleHeaderExcelDownload = useCallback(async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      if (tab === 'monthly' && !monthly.errorMessage && monthly.totalElements > 0) {
        await downloadMonthlyShootingXlsx(monthly.monthSort, monthly.totalElements);
      } else if (
        tab === 'daily' &&
        !daily.errorMessage &&
        daily.totalElements > 0 &&
        daily.committedRange.start &&
        daily.committedRange.end
      ) {
        await downloadDailyShootingXlsx(daily.committedRange, daily.totalElements);
      } else if (tab === 'footfall-monthly' && !footfallMonthly.errorMessage && footfallMonthly.totalElements > 0) {
        await downloadFootfallMonthlyXlsx(footfallMonthly.monthSort, footfallMonthly.totalElements);
      } else if (
        tab === 'footfall-daily' &&
        !footfallDaily.errorMessage &&
        footfallDaily.totalElements > 0 &&
        footfallDaily.committedRange.start &&
        footfallDaily.committedRange.end
      ) {
        await downloadFootfallDailyXlsx(footfallDaily.committedRange, footfallDaily.totalElements);
      }
    } catch {
      alert('엑셀 추출에 실패했습니다. 잠시 후 다시 시도해주세요.');
    } finally {
      setIsExporting(false);
    }
  }, [
    isExporting,
    tab,
    monthly.errorMessage,
    monthly.totalElements,
    monthly.monthSort,
    daily.errorMessage,
    daily.totalElements,
    daily.committedRange,
    footfallMonthly.errorMessage,
    footfallMonthly.totalElements,
    footfallMonthly.monthSort,
    footfallDaily.errorMessage,
    footfallDaily.totalElements,
    footfallDaily.committedRange,
  ]);

  const headerExcelDisabled = useMemo(() => {
    if (isExporting) return true;
    if (tab === 'monthly') {
      return Boolean(monthly.errorMessage) || monthly.totalElements === 0;
    }
    if (tab === 'daily') {
      return (
        Boolean(daily.errorMessage) ||
        daily.totalElements === 0 ||
        !daily.committedRange.start ||
        !daily.committedRange.end
      );
    }
    if (tab === 'footfall-monthly') {
      return Boolean(footfallMonthly.errorMessage) || footfallMonthly.totalElements === 0;
    }
    if (tab === 'footfall-daily') {
      return (
        Boolean(footfallDaily.errorMessage) ||
        footfallDaily.totalElements === 0 ||
        !footfallDaily.committedRange.start ||
        !footfallDaily.committedRange.end
      );
    }
    return true;
  }, [isExporting, tab, monthly, daily, footfallMonthly, footfallDaily]);

  const isExcelTab = tab === 'monthly' || tab === 'daily' || tab === 'footfall-monthly' || tab === 'footfall-daily';

  return (
    <div>
      <ReportPageHeader
        activeTab={tab}
        onExcelDownload={isExcelTab ? handleHeaderExcelDownload : undefined}
        excelDisabled={headerExcelDisabled}
      />
      <ReportTabBar active={tab} onChange={setTab} />

      {tab === 'monthly' && (
        <MonthlyShootingReportTable
          rows={monthly.rows}
          kioskNames={monthly.kioskNames}
          errorMessage={monthly.errorMessage}
          pageNum={monthly.pageNum}
          onPageChange={monthly.setPageNum}
          totalPages={monthly.totalPages}
          totalElements={monthly.totalElements}
          monthSort={monthly.monthSort}
          onMonthSortChange={monthly.setMonthSort}
        />
      )}

      {tab === 'daily' && (
        <DailyShootingReportPanel
          dateDraft={daily.dateDraft}
          setDateDraft={daily.setDateDraft}
          onRunQuery={daily.runQuery}
          onClearRange={daily.clearRange}
          isLoading={daily.isLoading}
          rows={daily.rows}
          kioskNames={daily.kioskNames}
          errorMessage={daily.errorMessage}
          pageNum={daily.pageNum}
          onPageChange={daily.setPageNum}
          totalPages={daily.totalPages}
          totalElements={daily.totalElements}
        />
      )}

      {tab === 'footfall-monthly' && (
        <>
          <MonthlyShootingReportTable
            title="월별 유동인구 리포트"
            rows={footfallMonthly.rows}
            kioskNames={footfallMonthly.kioskNames}
            errorMessage={footfallMonthly.errorMessage}
            pageNum={footfallMonthly.pageNum}
            onPageChange={footfallMonthly.setPageNum}
            totalPages={footfallMonthly.totalPages}
            totalElements={footfallMonthly.totalElements}
            monthSort={footfallMonthly.monthSort}
            onMonthSortChange={footfallMonthly.setMonthSort}
          />
          <p style={FOOTFALL_NOTE_STYLE}>{FOOTFALL_NOTE}</p>
        </>
      )}

      {tab === 'footfall-daily' && (
        <>
          <DailyShootingReportPanel
            dateDraft={footfallDaily.dateDraft}
            setDateDraft={footfallDaily.setDateDraft}
            onRunQuery={footfallDaily.runQuery}
            onClearRange={footfallDaily.clearRange}
            isLoading={footfallDaily.isLoading}
            rows={footfallDaily.rows}
            kioskNames={footfallDaily.kioskNames}
            errorMessage={footfallDaily.errorMessage}
            pageNum={footfallDaily.pageNum}
            onPageChange={footfallDaily.setPageNum}
            totalPages={footfallDaily.totalPages}
            totalElements={footfallDaily.totalElements}
          />
          <p style={FOOTFALL_NOTE_STYLE}>{FOOTFALL_NOTE}</p>
        </>
      )}

      {tab === 'ranking' && <OutfitRankingTabPanel outfit={outfitFilters} />}
      {tab === 'stats' && <OutfitStatsTabPanel outfit={outfitFilters} />}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes reportsSpin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
