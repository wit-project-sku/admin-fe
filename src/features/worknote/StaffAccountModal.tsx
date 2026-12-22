import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Check, ChevronDown, Trash2, X } from 'lucide-react';
import { ROLE_SUPER_ADMIN } from '../../hooks/auth-api/useGetMe';
import { useDeleteUser } from '../../hooks/user-api/useDeleteUser';
import type { UserListItem } from '../../hooks/user-api/useGetUsers';
import {
  useStaffProfile,
  useUpdateStaffHr,
  useUpdateStaffProfile,
  TEAM_LABEL,
  TEAMS,
  type StaffProfile,
  type Team,
} from '../../hooks/user-api/useStaffProfile';
import { worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import { normalizePhone } from '@/utils/normalizePhone';
import AccountFormModal from './AccountFormModal';
import { EditSec, F, ProfileSaverProvider, ProfileSections, Sec } from './ProfileSections';
import { dotDate, lastEditedText } from './staffProfileFormat';
import { Avatar } from './worknoteDisplay';
import WnModal from './WnModal';
import m from './MyPage.module.css';
import a from './StaffAccountModal.module.css';
import s from './worknote.module.css';

const roleLabel = (r: string) => (r === ROLE_SUPER_ADMIN ? '최고관리자' : r === 'ROLE_ADMIN' ? '관리자' : '팀원');

type Props = { user: UserListItem; meId?: number; onClose: () => void };

/** 팀원 계정 › 팀원 창 — 계정·회사 정보·팀원 정보를 한 창에서 보고, 묶음마다 '수정'으로 고친다. 관리자는 팀원이 적는 칸도 모두 고칠 수 있다. */
export default function StaffAccountModal({ user, meId, onClose }: Props) {
  const { data: p, error } = useStaffProfile(user.userId);
  const [editAccount, setEditAccount] = useState(false);
  const [editHr, setEditHr] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [delErr, setDelErr] = useState('');
  const { deleteUserAsync, isPending: deleting } = useDeleteUser();
  const { mutateAsync, isPending } = useUpdateStaffProfile(user.userId);
  const qc = useQueryClient();
  const isMe = user.userId === meId;
  // 최고관리자 계정은 본인만 고친다(서버도 막는다) — 팀원 정보 칸은 고칠 수 있다
  const locked = user.role === ROLE_SUPER_ADMIN && !isMe;
  const edited = p ? lastEditedText(p) : null;

  const remove = async () => {
    setDelErr('');
    try {
      await deleteUserAsync(user.userId);
      // 업무노트의 담당 이름·팀원 목록도 다시 받는다
      void qc.invalidateQueries({ queryKey: ['worknote'] });
      onClose();
    } catch (e) {
      setDelErr(worknoteErrorMessage(e));
    }
  };

  return (
    <WnModal onClose={onClose} className={a.modal}>
      <div className={a.wrap} role='group' aria-label={`${user.name} 팀원 정보`}>
        <div className={a.head}>
          <Avatar name={user.name} dim={!user.isActive} />
          <div className={a.who}>
            <h2>{user.name}</h2>
            <span className={s.note}>
              <span className={s.mono}>{user.username}</span> · {roleLabel(user.role)} ·{' '}
              {user.isActive ? '사용 중' : '사용 안 함'}
            </span>
          </div>
          <button type='button' className={s.iconBtn} onClick={onClose} title='닫기'>
            <X className={s.icon} />
          </button>
        </div>

        <div className={a.body}>
          {editAccount ? (
            <AccountFormModal user={user} meId={meId} inline onClose={() => setEditAccount(false)} />
          ) : (
            <Sec title='계정' onEdit={locked ? undefined : () => setEditAccount(true)}>
              <div className={m.grid}>
                <F label='이름' v={user.name} />
                <F label='아이디(사번)' v={user.username} />
                <F label='이메일' v={user.email} />
                <F label='전화번호' v={user.phoneNumber ? normalizePhone(user.phoneNumber) : null} num />
                <F label='권한' v={roleLabel(user.role)} />
                <F label='상태' v={user.isActive ? '사용 중' : '사용 안 함'} />
              </div>
              {locked && <p className={`${m.hint} ${a.gap}`}>최고관리자 계정은 본인만 고칠 수 있습니다</p>}
            </Sec>
          )}

          {error && <p className={s.errorBox}>{worknoteErrorMessage(error)}</p>}
          {!p && !error && <p className={s.note}>불러오는 중…</p>}
          {p &&
            (editHr ? (
              <HrForm d={p} onDone={() => setEditHr(false)} />
            ) : (
              <Sec title='회사 정보' todo={!p.team} onEdit={() => setEditHr(true)}>
                <div className={m.grid}>
                  <F
                    label='소속 팀'
                    v={
                      p.team ? (TEAM_LABEL[p.team as Team] ? `${p.team}(${TEAM_LABEL[p.team as Team]})` : p.team) : null
                    }
                  />
                  <F label='직위' v={p.position} />
                  <F label='입사일' v={dotDate(p.joinedOn)} num />
                </div>
              </Sec>
            ))}
          {p && (
            <ProfileSaverProvider value={{ save: mutateAsync, busy: isPending, contact: false }}>
              <ProfileSections p={p} />
            </ProfileSaverProvider>
          )}
        </div>

        <div className={a.foot}>
          {!isMe && !locked && (
            <>
              {confirmDel ? (
                <>
                  <button type='button' className={s.btn} onClick={() => setConfirmDel(false)}>
                    취소
                  </button>
                  <button type='button' className={`${s.btn} ${s.dangerText}`} onClick={remove} disabled={deleting}>
                    <Trash2 className={s.iconSm} />
                    삭제 확인
                  </button>
                  <span className={s.note}>삭제는 되돌릴 수 없습니다. 쓴 업무는 남습니다</span>
                </>
              ) : (
                <button type='button' className={`${s.btn} ${s.dangerText}`} onClick={() => setConfirmDel(true)}>
                  <Trash2 className={s.iconSm} />
                  계정 삭제
                </button>
              )}
            </>
          )}
          <span className={s.spacer} />
          {edited && <span className={s.note}>{edited}</span>}
        </div>
        {delErr && <p className={s.fErr}>{delErr}</p>}
      </div>
    </WnModal>
  );
}

function HrForm({ d, onDone }: { d: StaffProfile; onDone: () => void }) {
  const { mutateAsync, isPending } = useUpdateStaffHr();
  const [v, setV] = useState({ team: d.team ?? '', position: d.position ?? '', joinedOn: d.joinedOn ?? '' });
  const [err, setErr] = useState('');
  const save = async () => {
    setErr('');
    if (!v.team.trim()) return setErr('소속 팀을 골라 주세요');
    try {
      await mutateAsync({
        userId: d.userId,
        body: { ...v, team: v.team.trim() || null, employeeNo: d.employeeNo ?? '', joinedOn: v.joinedOn || null },
      });
      onDone();
    } catch (e) {
      setErr(worknoteErrorMessage(e));
    }
  };
  return (
    <EditSec title='회사 정보' onCancel={onDone} onSave={save} busy={isPending} err={err}>
      <div className={m.grid}>
        <div className={m.f}>
          <span className={m.fl}>
            소속 팀 <span className={a.req}>*</span>
          </span>
          <TeamSelect value={v.team} onChange={(team) => setV({ ...v, team })} />
        </div>
        <label className={m.f}>
          <span className={m.fl}>직위</span>
          <input
            className={s.input}
            maxLength={30}
            autoFocus
            placeholder='예: 대리'
            value={v.position}
            onChange={(e) => setV({ ...v, position: e.target.value })}
          />
        </label>
        <label className={m.f}>
          <span className={m.fl}>입사일</span>
          <input
            type='date'
            className={s.input}
            max='9999-12-31'
            value={v.joinedOn}
            onChange={(e) => setV({ ...v, joinedOn: e.target.value })}
          />
        </label>
      </div>
    </EditSec>
  );
}

/** 소속 팀 고르기 — 누르면 펼쳐지는 메뉴(캘린더 보기 메뉴와 같은 모양). 목록에 없으면 직접 입력 */
function TeamSelect({ value, onChange }: { value: string; onChange: (t: string) => void }) {
  const known = (TEAMS as string[]).includes(value);
  const [open, setOpen] = useState(false);
  const [typing, setTyping] = useState(!!value && !known);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);
  const label = (t: string) => (t ? (TEAM_LABEL[t as Team] ? `${t}(${TEAM_LABEL[t as Team]})` : t) : '팀을 고르세요');
  const pick = (t: string) => {
    setTyping(false);
    onChange(t);
    setOpen(false);
  };
  return (
    <div className={a.teamSel} ref={box}>
      {typing ? (
        <div className={a.teamType}>
          <input
            className={s.input}
            autoFocus
            maxLength={10}
            placeholder='팀 이름 (예: HR)'
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
          <button type='button' className={a.teamOpen} title='목록에서 고르기' onClick={() => setOpen(!open)}>
            <ChevronDown className={s.icon} />
          </button>
        </div>
      ) : (
        <button
          type='button'
          className={`${s.input} ${a.teamBtn} ${value ? '' : a.teamNone}`}
          aria-haspopup='listbox'
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <span>{label(value)}</span>
          <ChevronDown className={s.icon} />
        </button>
      )}
      {open && (
        <div className={a.teamMenu} role='listbox'>
          {TEAMS.map((t) => (
            <button
              key={t}
              type='button'
              role='option'
              aria-selected={!typing && t === value}
              className={!typing && t === value ? a.teamOn : ''}
              onClick={() => pick(t)}
            >
              <span className={a.teamChk}>{!typing && t === value && <Check className={s.iconSm} />}</span>
              {label(t)}
            </button>
          ))}
          <hr />
          <button
            type='button'
            role='option'
            aria-selected={typing}
            className={typing ? a.teamOn : ''}
            onClick={() => {
              if (!typing) onChange('');
              setTyping(true);
              setOpen(false);
            }}
          >
            <span className={a.teamChk}>{typing && <Check className={s.iconSm} />}</span>
            직접 입력
          </button>
        </div>
      )}
    </div>
  );
}
