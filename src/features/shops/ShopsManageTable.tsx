import shared from '@commons/shared.module.css';
import EditBtn from '@components/common/EditBtn';
import DeleteBtn from '@components/common/DeleteBtn';
import type { ShopRow } from './shopsListMappers';
import styles from './ShopsManageTable.module.css';
import { SHOP_TABLE_MESSAGES } from './shopsListConfig';

type ShopsManageTableProps = {
  loading: boolean;
  error: boolean;
  rows: ShopRow[];
  /** 표시할 상점이 없을 때 문구. */
  emptyMessage?: string;
  onEdit: (shop: ShopRow) => void;
  onDelete: (shop: ShopRow) => void;
  onRowClick?: (shop: ShopRow) => void;
  /** 노출 스위치를 누르면 호출. 없으면 스위치를 그리지 않고 상태만 보여 준다. */
  onToggleActive?: (shop: ShopRow) => void;
  /** 요청 중인 상점 id(문자열) — 그동안 스위치를 잠근다. */
  togglingIds?: ReadonlySet<string>;
};

const COL_COUNT = 8;

export function ShopsManageTable({
  loading,
  error,
  rows,
  emptyMessage = SHOP_TABLE_MESSAGES.empty,
  onEdit,
  onDelete,
  onRowClick,
  onToggleActive,
  togglingIds,
}: ShopsManageTableProps) {
  return (
    <div className={shared.tableResponsive}>
      <table className={shared.table}>
        <thead className={shared.thead}>
          <tr>
            <th className={`${shared.th} ${shared.thCenter}`}>ID</th>
            <th className={`${shared.th} ${shared.thLeft}`}>상점명</th>
            <th className={`${shared.th} ${shared.thLeft}`}>카테고리</th>
            <th className={`${shared.th} ${shared.thLeft}`}>주소</th>
            <th className={`${shared.th} ${shared.thCenter}`}>전화</th>
            <th className={`${shared.th} ${shared.thCenter}`}>이미지</th>
            <th className={`${shared.th} ${shared.thCenter}`}>노출</th>
            <th className={`${shared.th} ${shared.thRight}`}>관리</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            Array.from({ length: 6 }).map((_, idx) => (
              <tr key={`shop-skeleton-${idx}`} className={shared.skeletonRow}>
                {Array.from({ length: COL_COUNT }).map((__, col) => (
                  <td key={`shop-skeleton-${idx}-${col}`} className={shared.td}>
                    <span className={shared.skeletonLine} />
                  </td>
                ))}
              </tr>
            ))
          ) : error ? (
            <tr>
              <td colSpan={COL_COUNT} className={`${shared.tableStateCell} ${shared.tableStateError}`}>
                {SHOP_TABLE_MESSAGES.loadError}
              </td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={COL_COUNT} className={shared.tableStateCell}>
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((s) => (
              <tr
                key={String(s.id)}
                className={`${shared.tr} ${s.active ? '' : styles.rowInactive}`}
                onClick={() => onRowClick?.(s)}
                style={{ cursor: onRowClick ? 'pointer' : undefined }}
              >
                <td className={`${shared.td} ${shared.tdCenter} ${shared.tdMono}`}>
                  #{String(s.id).padStart(3, '0')}
                </td>
                <td className={`${shared.td} ${shared.tdLeft}`}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    {s.imageUrl ? (
                      <img
                        src={s.imageUrl}
                        alt=''
                        className={styles.thumb}
                        style={{ width: 48, height: 48, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                      />
                    ) : (
                      <div
                        className={styles.thumb}
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: 8,
                          background: '#f1f5f9',
                          flexShrink: 0,
                        }}
                      />
                    )}
                    <strong className={styles.shopName}>{s.name}</strong>
                  </div>
                </td>
                <td className={`${shared.td} ${shared.tdLeft}`}>{s.category ?? '—'}</td>
                <td className={`${shared.td} ${shared.tdLeft}`}>{s.address ?? '—'}</td>
                <td className={`${shared.td} ${shared.tdCenter}`}>{s.tel ?? '—'}</td>
                <td className={`${shared.td} ${shared.tdCenter}`}>
                  <span className={shared.badge} style={{ background: '#f1f5f9' }}>
                    {s.imageCount}장
                  </span>
                </td>
                <td className={`${shared.td} ${shared.tdCenter}`} onClick={(e) => e.stopPropagation()}>
                  <span className={styles.activeCell}>
                    {onToggleActive ? (
                      <button
                        type='button'
                        role='switch'
                        aria-checked={s.active}
                        aria-label={`${s.name} 키오스크·앱 노출`}
                        title={s.active ? '키오스크·앱에 보이는 중 — 누르면 숨김' : '숨김 — 누르면 키오스크·앱에 보임'}
                        className={`${styles.switch} ${s.active ? styles.switchOn : ''}`}
                        disabled={togglingIds?.has(String(s.id))}
                        onClick={() => onToggleActive(s)}
                      />
                    ) : null}
                    <span className={styles.activeLabel}>{s.active ? '켜짐' : '꺼짐'}</span>
                  </span>
                </td>
                <td className={shared.td}>
                  <div
                    className={shared.actionGroup}
                    style={{ justifyContent: 'flex-end' }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <EditBtn onClick={() => onEdit(s)} />
                    <DeleteBtn onClick={() => onDelete(s)} />
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
