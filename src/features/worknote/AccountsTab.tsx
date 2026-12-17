import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Pencil, Trash2, UserPlus } from 'lucide-react';
import { useDeleteUser } from '../../hooks/user-api/useDeleteUser';
import { useGetUsers, type UserListItem } from '../../hooks/user-api/useGetUsers';
import { useGetMe } from '../../hooks/auth-api/useGetMe';
import { useStaffProfileSummaries } from '../../hooks/user-api/useStaffProfile';
import StaffProfilePanel from './StaffProfilePanel';
import { dotDate } from './staffProfileFormat';
import AccountFormModal, { MAX_ADMINS } from './AccountFormModal';
import { worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import { Avatar } from './worknoteDisplay';
import a from './AccountsTab.module.css';
import s from './worknote.module.css';

type StatusTab = '사용 중' | '사용 안 함' | '전체';
const TABS: StatusTab[] = ['사용 중', '사용 안 함', '전체'];
const norm = (v: string) => v.toLowerCase().replace(/\s+/g, '');

/** 팀원 계정 — 관리자·개발자에게만. 팀원(ROLE_EMPLOYEE) 계정을 만들고 수정·삭제한다. 삭제해도 쓴 기록은 남는다. */
export default function AccountsTab() {
  const emps = useGetUsers({ pageNum: 1, pageSize: 500, filter: 'ROLE_EMPLOYEE' });
  const admins = useGetUsers({ pageNum: 1, pageSize: 500, filter: 'ROLE_ADMIN' });
  const error = emps.error ?? admins.error;
  const isLoading = emps.isLoading || admins.isLoading;
  const { data: me } = useGetMe();
  const [tab, setTab] = useState<StatusTab>('사용 중');
  const [q, setQ] = useState('');
  const [form, setForm] = useState<{ user?: UserListItem } | null>(null);
  const [delTarget, setDelTarget] = useState<number | null>(null);
  const [delErr, setDelErr] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const { data: summaries } = useStaffProfileSummaries(true);
  const info = new Map((summaries ?? []).map((x) => [x.userId, x]));
  const { deleteUserAsync, isPending: deleting } = useDeleteUser();
  const qc = useQueryClient();

  const remove = async (userId: number) => {
    setDelErr('');
    try {
      await deleteUserAsync(userId);
      setDelTarget(null);
      // 업무노트의 담당 이름·팀원 목록도 다시 받는다
      void qc.invalidateQueries({ queryKey: ['worknote'] });
    } catch (e) {
      setDelErr(worknoteErrorMessage(e));
    }
  };

  // 팀원 + 관리자(개발자 계정은 관리자가 다룰 수 없어 뺀다)
  const emp = [...(emps.data?.content ?? []), ...(admins.data?.content ?? [])].filter(
    (u) => u.role === 'ROLE_EMPLOYEE' || u.role === 'ROLE_ADMIN',
  );
  const adminCount = emp.filter((u) => u.role === 'ROLE_ADMIN').length;
  const count: Record<StatusTab, number> = {
    '사용 중': emp.filter((u) => u.isActive).length,
    '사용 안 함': emp.filter((u) => !u.isActive).length,
    전체: emp.length,
  };
  const list = emp
    .filter((u) => tab === '전체' || (tab === '사용 중') === u.isActive)
    .filter((u) => !q || norm(u.name + u.username).includes(norm(q)))
    .sort((x, y) => Number(y.isActive) - Number(x.isActive) || x.name.localeCompare(y.name, 'ko'));

  return (
    <>
      <div className={s.head}>
        <h1>팀원 계정</h1>
        <span className={s.note}>
          팀원 계정을 만들고 권한을 바꿉니다 · 관리자 {adminCount}/{MAX_ADMINS}명 · 줄을 누르면 팀원 정보가 열립니다
        </span>
        <span className={s.spacer} />
        <button type='button' className={`${s.btn} ${s.primary}`} onClick={() => setForm({})}>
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
          placeholder='이름 · 아이디 찾기'
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      {error && <p className={s.errorBox}>{worknoteErrorMessage(error)}</p>}
      {delErr && <p className={s.errorBox}>{delErr}</p>}
      <table className={`${s.tbl} ${a.tbl}`}>
        <thead>
          <tr>
            <th style={{ width: 200 }}>이름</th>
            <th style={{ width: 160 }}>아이디</th>
            <th style={{ width: 100 }}>권한</th>
            <th style={{ width: 120 }}>직위</th>
            <th style={{ width: 130 }}>입사일</th>
            <th>팀원 정보</th>
            <th style={{ width: 110 }}>상태</th>
            <th style={{ width: 200 }} />
          </tr>
        </thead>
        <tbody>
          {list.map((u) => (
            <tr
              key={u.userId}
              className={`${s.rowClick} ${u.isActive ? '' : a.off} ${open === u.userId ? s.rowSel : ''}`}
              onClick={() => setOpen(open === u.userId ? null : u.userId)}
            >
              <td>
                <div className={s.who}>
                  <Avatar name={u.name} dim={!u.isActive} />
                  {u.name}
                </div>
              </td>
              <td className={a.mono}>{u.username}</td>
              <td>
                <span className={u.role === 'ROLE_ADMIN' ? a.roleAdmin : a.roleEmp}>
                  {u.role === 'ROLE_ADMIN' ? '관리자' : '팀원'}
                </span>
              </td>
              <td>{info.get(u.userId)?.position ?? '—'}</td>
              <td className={s.num}>{dotDate(info.get(u.userId)?.joinedOn) ?? '—'}</td>
              <td>
                <span className={info.get(u.userId)?.filled ? a.stOn : a.stOff}>
                  {info.get(u.userId)?.filled ? '입력함' : '아직 안 씀'}
                </span>
              </td>
              <td>
                <span className={u.isActive ? a.stOn : a.stOff}>{u.isActive ? '사용 중' : '사용 안 함'}</span>
              </td>
              <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }} onClick={(e) => e.stopPropagation()}>
                {delTarget === u.userId ? (
                  <>
                    <button type='button' className={s.act} onClick={() => setDelTarget(null)}>
                      <span>취소</span>
                    </button>
                    <button
                      type='button'
                      className={`${s.act} ${s.dangerText}`}
                      onClick={() => remove(u.userId)}
                      disabled={deleting}
                    >
                      <Trash2 className={s.iconSm} />
                      <span>삭제 확인</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button type='button' className={s.act} onClick={() => setForm({ user: u })}>
                      <Pencil className={s.iconSm} />
                      <span>수정</span>
                    </button>
                    {u.userId !== me?.userId && (
                      <button
                        type='button'
                        className={`${s.act} ${s.dangerText}`}
                        onClick={() => setDelTarget(u.userId)}
                      >
                        <Trash2 className={s.iconSm} />
                        <span>삭제</span>
                      </button>
                    )}
                  </>
                )}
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
      <p className={`${s.note} ${a.foot}`}>
        입점사 계정은 관리자 웹 › 사용자 관리에서 다룹니다. 사용 안 함 · 삭제한 팀원은 로그인할 수 없고 팀원별로
        조회에서 빠집니다. 쓴 기록은 남으며, 삭제한 팀원의 기록은 프로젝트 보기에서 관리자가 지울 수 있습니다. 삭제는
        되돌릴 수 없습니다
      </p>
      {open != null && <StaffProfilePanel userId={open} onClose={() => setOpen(null)} />}
      {form && (
        <AccountFormModal
          user={form.user}
          adminCount={adminCount}
          meId={me?.userId}
          onClose={() => setForm(null)}
          onCreated={() => setTab('사용 중')}
        />
      )}
    </>
  );
}
