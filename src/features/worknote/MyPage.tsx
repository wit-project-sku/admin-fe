import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { useMyProfile, useUpdateMyProfile } from '../../hooks/user-api/useStaffProfile';
import { worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import { getRoleLabel } from '../../utils/roleAccess';
import type { UserRole } from '../../hooks/auth-api/useGetMe';
import PasswordModal from './PasswordModal';
import { ProfileDueNote } from './ProfileState';
import { dotDate, lastEditedText } from './staffProfileFormat';
import { ProfileSaverProvider, ProfileSections } from './ProfileSections';
import m from './MyPage.module.css';
import s from './worknote.module.css';

/** 마이페이지 — 본인 팀원 정보 보기·수정, 비밀번호 변경. 본인과 관리자만 볼 수 있다. */
export default function MyPage() {
  const { data: p, error, isLoading } = useMyProfile();
  const [pwOpen, setPwOpen] = useState(false);
  const { mutateAsync, isPending } = useUpdateMyProfile();

  if (isLoading) return <p className={s.note}>불러오는 중…</p>;
  if (error || !p) return <p className={s.errorBox}>{worknoteErrorMessage(error)}</p>;

  const edited = lastEditedText(p);

  return (
    <ProfileSaverProvider value={{ save: mutateAsync, busy: isPending, contact: true }}>
      <div className={s.head}>
        <h1>마이페이지</h1>
        <span className={s.note}>본인과 관리자만 볼 수 있습니다</span>
        <span className={s.spacer} />
        {edited && <span className={s.note}>{edited}</span>}
      </div>
      {!p.filled && <ProfileDueNote p={p} />}
      <div className={m.me}>
        <aside className={`${m.card} ${m.side}`}>
          <div className={m.big}>{p.name.slice(0, 1)}</div>
          <div className={m.nm}>{p.name}</div>
          <div className={m.pos}>{[p.position, getRoleLabel(p.role as UserRole)].filter(Boolean).join(' · ')}</div>
          <dl className={m.kv}>
            <dt>입사일</dt>
            <dd className={s.num}>{dotDate(p.joinedOn) ?? '—'}</dd>
            <dt>아이디(사번)</dt>
            <dd>{p.username}</dd>
          </dl>
          <p className={m.hint}>직위 · 입사일은 회사에서 입력합니다. 다른 칸은 관리자도 고칠 수 있습니다</p>
          <button type='button' className={`${s.btn} ${m.full}`} onClick={() => setPwOpen(true)}>
            <KeyRound className={s.icon} />
            비밀번호 변경
          </button>
        </aside>
        <div className={m.secs}>
          <ProfileSections p={p} />
        </div>
      </div>
      {pwOpen && <PasswordModal onClose={() => setPwOpen(false)} />}
    </ProfileSaverProvider>
  );
}
