import { useState } from 'react';
import shared from '@commons/shared.module.css';
import Pagination from '@components/common/Pagination';
import type { AppUserTrendRow } from '../../hooks/app-user-stats-api/appUserStatsTypes';
import { formatCount } from './appUserStatsFormat';
import s from './AppUserStats.module.css';

const PAGE_SIZE = 15;
const COL_COUNT = 5;

type AppUserTrendTableProps = {
  rows: AppUserTrendRow[];
  /** 첫 칸 머리글 — 날짜 · 월 */
  periodLabel: string;
  isLoading: boolean;
  isError: boolean;
};

function NetCell({ value }: { value: number }) {
  if (value === 0) return <>0</>;
  return <span className={value > 0 ? s.netUp : s.netDown}>{value > 0 ? `+${formatCount(value)}` : formatCount(value)}</span>;
}

/** 추이 표 — 최신부터. 기간이 바뀌면 부모가 key 로 새로 그려 1페이지로 돌아간다. */
export function AppUserTrendTable({ rows, periodLabel, isLoading, isError }: AppUserTrendTableProps) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const visible = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return (
    <>
      <div className={shared.tableResponsive}>
        <table className={shared.table}>
          <thead className={shared.thead}>
            <tr>
              <th className={`${shared.th} ${shared.thLeft}`}>{periodLabel}</th>
              <th className={`${shared.th} ${shared.thRight}`}>신규 가입</th>
              <th className={`${shared.th} ${shared.thRight}`}>탈퇴</th>
              <th className={`${shared.th} ${shared.thRight}`}>순증감</th>
              <th className={`${shared.th} ${shared.thRight}`}>회원 수</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={`skeleton-${i}`} className={shared.skeletonRow}>
                  {Array.from({ length: COL_COUNT }).map((__, c) => (
                    <td key={c} className={shared.td}>
                      <span className={shared.skeletonLine} />
                    </td>
                  ))}
                </tr>
              ))
            ) : isError ? (
              <tr>
                <td colSpan={COL_COUNT} className={`${shared.tableStateCell} ${shared.tableStateError}`}>
                  가입자 추이를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.
                </td>
              </tr>
            ) : visible.length === 0 ? (
              <tr>
                <td colSpan={COL_COUNT} className={shared.tableStateCell}>
                  이 기간에는 가입자 데이터가 없습니다.
                </td>
              </tr>
            ) : (
              visible.map((r) => (
                <tr key={r.date} className={shared.tr}>
                  <td className={`${shared.td} ${shared.tdLeft} ${shared.tdMono}`}>{r.date}</td>
                  <td className={`${shared.td} ${shared.tdRight}`}>{formatCount(r.signups)}</td>
                  <td className={`${shared.td} ${shared.tdRight}`}>{formatCount(r.withdrawals)}</td>
                  <td className={`${shared.td} ${shared.tdRight}`}>
                    <NetCell value={r.signups - r.withdrawals} />
                  </td>
                  <td className={`${shared.td} ${shared.tdRight}`}>
                    <strong>{formatCount(r.members)}</strong>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <Pagination currentPage={current} totalPages={totalPages} onPageChange={setPage} totalCount={rows.length} unit='건' />
    </>
  );
}
