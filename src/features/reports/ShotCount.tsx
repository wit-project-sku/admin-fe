import s from '@pages/ReportsPage.module.css';
import { AUTO_TOTAL_KEY, autoKey } from './shootingStatsMappers';

type Row = Record<string, string | number>;

type ShotCountProps = {
  row: Row;
  /** 지점 이름. 빼면 합계 칸. */
  kioskName?: string;
};

/** 촬영 수 한 칸 — 전체 건수, 자동 촬영이 있으면 아래에 방문객·자동으로 나눠 적는다. */
export function ShotCount({ row, kioskName }: ShotCountProps) {
  const total = Number((kioskName == null ? row.total : row[kioskName]) ?? 0);
  const auto = Number(row[kioskName == null ? AUTO_TOTAL_KEY : autoKey(kioskName)] ?? 0);

  return (
    <>
      {total.toLocaleString()}
      {auto > 0 ? (
        <span className={s.shotSplit}>
          방문객 {(total - auto).toLocaleString()} · 자동 {auto.toLocaleString()}
        </span>
      ) : null}
    </>
  );
}
