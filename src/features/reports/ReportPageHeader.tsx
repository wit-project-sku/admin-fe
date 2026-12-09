import shared from '@commons/shared.module.css';
import type { ReportTab } from './reportTypes';
import { StatsChannelSwitch } from '@commons/StatsChannelSwitch';

type ReportPageHeaderProps = {
  activeTab: ReportTab;
  onExcelDownload?: () => void;
  excelDisabled?: boolean;
};

export function ReportPageHeader({ activeTab, onExcelDownload, excelDisabled }: ReportPageHeaderProps) {
  // 유동인구 탭은 촬영 주체(channel)와 무관하므로 전환 스위치를 숨긴다.
  const isFootfallTab = activeTab === 'footfall-monthly' || activeTab === 'footfall-daily';
  const showExcelShortcut = activeTab === 'monthly' || activeTab === 'daily' || isFootfallTab;

  return (
    <div className={shared.pageHeader}>
      <div>
        <h1 className={shared.pageTitle}>지점 성과 리포트</h1>
        <p className={shared.pageSubtitle}>Analytics Report</p>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
      {isFootfallTab ? null : <StatsChannelSwitch />}
      {showExcelShortcut ? (
        <button
          type="button"
          className={shared.btnGreen}
          onClick={onExcelDownload}
          disabled={!onExcelDownload || Boolean(excelDisabled)}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          EXCEL 다운로드
        </button>
      ) : null}
      </div>
    </div>
  );
}
