import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { useGetUsers, type UserListItem } from '../../hooks/user-api/useGetUsers';
import { ROLE_SUPER_ADMIN, useGetMe } from '../../hooks/auth-api/useGetMe';
import { useStaffProfileSummaries } from '../../hooks/user-api/useStaffProfile';
import { normalizePhone } from '@/utils/normalizePhone';
import { dotDate } from './staffProfileFormat';
import AccountFormModal from './AccountFormModal';
import StaffAccountModal from './StaffAccountModal';
import { worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import { Avatar } from './worknoteDisplay';
import a from './AccountsTab.module.css';
import s from './worknote.module.css';

type StatusTab = '사용 중' | '사용 안 함' | '전체';
const TABS: StatusTab[] = ['사용 중', '사용 안 함', '전체'];
const norm = (v: string) => v.toLowerCase().replace(/\s+/g, '');

/** 팀원 계정 — 관리자·개발자에게만. 팀원 계정을 만들고, 줄을 누르면 팀원 창에서 계정·팀원 정보를 보고 고치거나 지운다. 삭제해도 쓴 기록은 남는다. */
export default function AccountsTab() {
  const emps = useGetUsers({ pageNum: 1, pageSize: 500, filter: 'ROLE_EMPLOYEE' });
  const admins = useGetUsers({ pageNum: 1, pageSize: 500, filter: 'ROLE_ADMIN' });
  const supers = useGetUsers({ pageNum: 1, pageSize: 500, filter: 'ROLE_SUPER_ADMIN' });
  const error = emps.error ?? admins.error ?? supers.error;
  const isLoading = emps.isLoading || admins.isLoading || supers.isLoading;
  const { data: me } = useGetMe();
  const [tab, setTab] = useState<StatusTab>('사용 중');
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const { data: summaries } = useStaffProfileSummaries(true);
  const info = new Map((summaries ?? []).map((x) => [x.userId, x]));

  // 최고관리자 + 관리자 + 팀원(개발자 계정은 관리자가 다룰 수 없어 뺀다)
  const emp = [...(supers.data?.content ?? []), ...(emps.data?.content ?? []), ...(admins.data?.content ?? [])].filter(
    (u) => u.role === 'ROLE_EMPLOYEE' || u.role === 'ROLE_ADMIN' || u.role === ROLE_SUPER_ADMIN,
  );
  const rank = (u: UserListItem) => (u.role === ROLE_SUPER_ADMIN ? 0 : 1);
  const count: Record<StatusTab, number> = {
    '사용 중': emp.filter((u) => u.isActive).length,
    '사용 안 함': emp.filter((u) => !u.isActive).length,
    전체: emp.length,
  };
  const list = emp
    .filter((u) => tab === '전체' || (tab === '사용 중') === u.isActive)
    .filter((u) => !q || norm(u.name + u.username).includes(norm(q)))
    // 최고관리자는 언제나 맨 위(사용 안 함이어도) → 사용 중 → 이름순
    .sort((x, y) => rank(x) - rank(y) || Number(y.isActive) - Number(x.isActive) || x.name.localeCompare(y.name, 'ko'));

  // 고친 뒤에도 최신 목록 값으로 창을 그린다
  const openUser = emp.find((u) => u.userId === open);

  return (
    <>
      <div className={s.head}>
        <h1>팀원 계정</h1>
        <span className={s.note}>줄을 누르면 팀원 정보를 보고 고칠 수 있습니다</span>
        <span className={s.spacer} />
        <button type='button' className={`${s.btn} ${s.primary}`} onClick={() => setCreating(true)}>
          <UserPlus className={s.icon} />
          팀원 계정 만들기
        </button>
      </div>
      <div className={s.filters}>
        <div className={s.seg}>
          {TABS.map((t) => (
            <button key={t} type='button' className={t === tab ? s.on : ''} onClick={() => setTab(t)}>
              {t} <span className={s.num}>{count[t]}</span>
            </button>
          ))}
        </div>
        <input
          className={`${s.input} ${a.search}`}
          placeholder='이름, 아이디(사번)으로 검색'
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      {error && <p className={s.errorBox}>{worknoteErrorMessage(error)}</p>}
      <table className={`${s.tbl} ${a.tbl}`}>
        <thead>
          <tr>
            <th>이름</th>
            <th style={{ width: 150 }}>아이디(사번)</th>
            <th style={{ width: 100 }}>권한</th>
            <th style={{ width: 110 }}>소속 팀</th>
            <th style={{ width: 110 }}>직위</th>
            <th style={{ width: 150 }}>전화번호</th>
            <th style={{ width: 120 }}>입사일</th>
            <th style={{ width: 110 }}>상태</th>
          </tr>
        </thead>
        <tbody>
          {list.map((u) => (
            <tr
              key={u.userId}
              className={`${s.rowClick} ${u.isActive ? '' : a.off} ${open === u.userId ? s.rowSel : ''}`}
              onClick={() => setOpen(u.userId)}
            >
              <td>
                <div className={s.who}>
                  <Avatar name={u.name} dim={!u.isActive} />
                  {u.name}
                </div>
              </td>
              <td className={a.mono}>{u.username}</td>
              <td>
                <span
                  className={
                    u.role === ROLE_SUPER_ADMIN ? a.roleSuper : u.role === 'ROLE_ADMIN' ? a.roleAdmin : a.roleEmp
                  }
                >
                  {u.role === ROLE_SUPER_ADMIN ? '최고관리자' : u.role === 'ROLE_ADMIN' ? '관리자' : '팀원'}
                </span>
              </td>
              <td>{info.get(u.userId)?.team ?? <span className={s.note}>—</span>}</td>
              <td>{info.get(u.userId)?.position ?? <span className={s.note}>—</span>}</td>
              <td className={s.num}>{u.phoneNumber ? normalizePhone(u.phoneNumber) : '—'}</td>
              <td className={s.num}>{dotDate(info.get(u.userId)?.joinedOn) ?? '—'}</td>
              <td>
                <span className={u.isActive ? a.stOn : a.stOff}>{u.isActive ? '사용 중' : '사용 안 함'}</span>
              </td>
            </tr>
          ))}
          {!isLoading && list.length === 0 && (
            <tr>
              <td colSpan={8} className={s.note}>
                {q ? '찾은 계정이 없습니다' : '계정이 없습니다'}
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {openUser && <StaffAccountModal user={openUser} meId={me?.userId} onClose={() => setOpen(null)} />}
      {creating && (
        <AccountFormModal meId={me?.userId} onClose={() => setCreating(false)} onCreated={() => setTab('사용 중')} />
      )}
    </>
  );
}
