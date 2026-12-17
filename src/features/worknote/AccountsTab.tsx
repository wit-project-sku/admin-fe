import { useState } from 'react';
import { Pencil, UserPlus } from 'lucide-react';
import { useGetUsers, type UserListItem } from '../../hooks/user-api/useGetUsers';
import AccountFormModal from './AccountFormModal';
import { worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import { Avatar } from './worknoteDisplay';
import a from './AccountsTab.module.css';
import { normalizePhone } from '@/utils/normalizePhone';
import s from './worknote.module.css';

type StatusTab = '사용 중' | '사용 안 함' | '전체';
const TABS: StatusTab[] = ['사용 중', '사용 안 함', '전체'];
const norm = (v: string) => v.toLowerCase().replace(/\s+/g, '');

/** 팀원 계정 — 관리자·개발자에게만. 직원(ROLE_EMPLOYEE) 계정만 만들고 고친다. 지우는 대신 사용 안 함. */
export default function AccountsTab() {
  const { data, error, isLoading } = useGetUsers({ pageNum: 1, pageSize: 500, filter: 'ROLE_EMPLOYEE' });
  const [tab, setTab] = useState<StatusTab>('사용 중');
  const [q, setQ] = useState('');
  const [form, setForm] = useState<{ user?: UserListItem } | null>(null);

  const emp = (data?.content ?? []).filter((u) => u.role === 'ROLE_EMPLOYEE');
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
        <span className={s.note}>직원 계정을 만들고 고칩니다 · 관리자에게만 보이는 탭</span>
        <span className={s.spacer} />
        <button type='button' className={`${s.btn} ${s.primary}`} onClick={() => setForm({})}>
          <UserPlus className={s.icon} />
          직원 계정 만들기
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
      <table className={`${s.tbl} ${a.tbl}`}>
        <thead>
          <tr>
            <th style={{ width: 200 }}>이름</th>
            <th style={{ width: 160 }}>아이디</th>
            <th>이메일</th>
            <th style={{ width: 160 }}>휴대폰</th>
            <th style={{ width: 130 }}>계정 생성일</th>
            <th style={{ width: 110 }}>상태</th>
            <th style={{ width: 100 }} />
          </tr>
        </thead>
        <tbody>
          {list.map((u) => (
            <tr key={u.userId} className={u.isActive ? '' : a.off}>
              <td>
                <div className={s.who}>
                  <Avatar name={u.name} dim={!u.isActive} />
                  {u.name}
                </div>
              </td>
              <td className={a.mono}>{u.username}</td>
              <td className={a.mono}>{u.email}</td>
              <td className={a.mono}>{normalizePhone(u.phoneNumber)}</td>
              <td className={s.num}>{u.createdAt ? u.createdAt.slice(0, 10).replaceAll('-', '.') : '—'}</td>
              <td>
                <span className={u.isActive ? a.stOn : a.stOff}>{u.isActive ? '사용 중' : '사용 안 함'}</span>
              </td>
              <td style={{ textAlign: 'right' }}>
                <button type='button' className={s.act} onClick={() => setForm({ user: u })}>
                  <Pencil className={s.iconSm} />
                  <span>고치기</span>
                </button>
              </td>
            </tr>
          ))}
          {!isLoading && list.length === 0 && (
            <tr>
              <td colSpan={7} className={s.note}>
                {q ? '찾은 계정이 없습니다' : '계정이 없습니다'}
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <p className={`${s.note} ${a.foot}`}>
        관리자 · 입점사 계정은 관리자 웹 › 사용자 관리에서 다룹니다. 사용 안 함으로 바꾼 직원은 로그인할 수 없고 팀원별
        업무에서 빠지며, 쓴 업무는 남습니다
      </p>
      {form && <AccountFormModal user={form.user} onClose={() => setForm(null)} onCreated={() => setTab('사용 중')} />}
    </>
  );
}
