import shared from '@commons/shared.module.css';
import Pagination from '@components/common/Pagination';
import type { MonthlyShootingSort } from '../../hooks/dashboard-api/useGetMonthlyShootingStats';
import s from '@pages/ReportsPage.module.css';
import { KioskColumnHeader } from './KioskColumnHeader';
import { REPORT_MESSAGES } from './reportMessages';
import { ShotCount } from './ShotCount';

type MonthlyShootingReportTableProps = {
  rows: Record<string, string | number>[];
  kioskNames: string[];
  errorMessage: string;
  pageNum: number;
  onPageChange: (page: number) => void;
  totalPages: number;
  totalElements: number;
  monthSort: MonthlyShootingSort;
  onMonthSortChange: (sort: MonthlyShootingSort) => void;
  /** 카드 제목. 기본 '월별 상세 리포트'(유동인구 탭은 '월별 유동인구 리포트'). */
  title?: string;
};

export function MonthlyShootingReportTable({
  rows,
  kioskNames,
  errorMessage,
  pageNum,
  onPageChange,
  totalPages,
  totalElements,
  monthSort,
  onMonthSortChange,
  title = '월별 상세 리포트',
}: MonthlyShootingReportTableProps) {
  const colCount = kioskNames.length + 2;

  return (
    <div className={shared.card}>
      <div
        className={shared.cardHead}
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <span className={shared.cardTitle}>{title}</span>
        <div className={s.segment} role="group" aria-label="월별 정렬">
          <button
            type="button"
            className={`${s.segmentBtn} ${monthSort === 'latest' ? s.segmentBtnActive : ''}`}
            onClick={() => onMonthSortChange('latest')}
          >
            최신순
          </button>
          <button
            type="button"
            className={`${s.segmentBtn} ${monthSort === 'oldest' ? s.segmentBtnActive : ''}`}
            onClick={() => onMonthSortChange('oldest')}
          >
            등록순
          </button>
        </div>
      </div>
      <div className={shared.tableResponsive}>
        <table className={shared.table} style={{ minWidth: 700 }}>
          <thead>
            <tr className={s.darkHead}>
              <th className={`${s.darkTh} ${s.shootingTimeCol}`}>Month</th>
              {kioskNames.map((name) => (
                <KioskColumnHeader key={name} name={name} />
              ))}
              <th className={s.darkThAccent}>Total</th>
            </tr>
          </thead>
          <tbody>
            {errorMessage ? (
              <tr>
                <td colSpan={colCount} className={`${shared.tableStateCell} ${shared.tableStateError}`}>
                  {errorMessage}
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={colCount} className={shared.tableStateCell}>
                  {REPORT_MESSAGES.tableEmpty}
                </td>
              </tr>
            ) : (
              rows.map((row, i) => (
                <tr
                  key={String(row.month)}
                  className={shared.tr}
                  style={{ background: i % 2 === 1 ? '#fafbff' : 'white' }}
                >
                  <td className={`${shared.td} ${shared.tdBold} ${s.shootingTimeCol}`}>{row.month}</td>
                  {kioskNames.map((name) => (
                    <td key={name} className={`${shared.td} ${shared.tdMuted} ${s.kioskTd}`}>
                      <ShotCount row={row} kioskName={name} />
                    </td>
                  ))}
                  <td
                    className={`${shared.td} ${shared.tdRight} ${shared.tdBold}`}
                    style={{ background: '#eff6ff', color: '#2563eb' }}
                  >
                    <ShotCount row={row} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {!errorMessage && rows.length > 0 && totalElements > 0 ? (
        <div style={{ marginTop: 16 }}>
          <Pagination
            currentPage={pageNum}
            totalPages={totalPages}
            onPageChange={onPageChange}
            totalCount={totalElements}
          />
        </div>
      ) : null}
    </div>
  );
}
