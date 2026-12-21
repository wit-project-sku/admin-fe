import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ME_QUERY_KEY } from '../../hooks/auth-api/useGetMe';
import { authStoreApi } from '../../stores/authStore';
import { useCreateUser } from '../../hooks/user-api/useCreateUser';
import type { AdminUserRole, UserListItem } from '../../hooks/user-api/useGetUsers';
import { useChangeUsername, useUpdateUser } from '../../hooks/user-api/useUpdateUser';
import { worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import WnModal from './WnModal';
import { PHONE_DIGITS, phoneDigits } from '@/utils/normalizePhone';
import m from './MyPage.module.css';
import s from './worknote.module.css';

// admin-be SignUpRequest 와 같은 규칙
const NAME = /^[A-Za-z가-힣0-9 ]{2,40}$/;
/** 아이디(사번) = 로그인(영문·숫자만) */
const USERNAME = /^[A-Za-z0-9]{1,20}$/;
const NOT_ID = /[^A-Za-z0-9]/g;
const ID_WARN = '아이디(사번)은 영문과 숫자만 쓸 수 있습니다';
const PASSWORD = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[$@!%*?&])[A-Za-z\d$@!%*?&]{8,20}$/;
const EMAIL = /^\S+@\S+\.\S+$/;

type Props = {
  user?: UserListItem;
  /** 로그인한 내 계정 id — 내 권한은 바꿀 수 없다 */
  meId?: number;
  /** 팀원 창 안의 '계정' 묶음으로 그린다(창 없이) */
  inline?: boolean;
  onClose: () => void;
  onCreated?: () => void;
};

/** 팀원 계정 만들기·고치기 — 권한은 팀원·관리자 두 가지만(관리자 수 제한 없음, 내 권한은 못 바꿈, 최고관리자는 개발자가 서버에서 지정). 아이디(사번)은 관리자가 바꿀 수 있고,
 * 비밀번호는 만들 때만 정한다(그 뒤에는 본인만 마이페이지에서 바꾼다). */
export default function AccountFormModal({ user, meId, inline = false, onClose, onCreated }: Props) {
  const qc = useQueryClient();
  const { createUserAsync, isPending: creating } = useCreateUser();
  const { updateUserAsync, isPending: updating } = useUpdateUser();
  const { changeUsernameAsync, isPending: renaming } = useChangeUsername();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name ?? '');
  const [username, setUsername] = useState(user?.username ?? '');
  const [pw, setPw] = useState('');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(phoneDigits(user?.phoneNumber));
  const [active, setActive] = useState(user?.isActive ?? true);
  const [role, setRole] = useState<AdminUserRole>(user?.role ?? 'ROLE_EMPLOYEE');
  const isMe = !!user && user.userId === meId;
  const [err, setErr] = useState('');
  // 한글·특수문자를 치면 지우고 바로 알려 준다(전에는 아무 반응 없이 지워져 고장처럼 보였다)
  const [idWarn, setIdWarn] = useState(false);
  const onId = (v: string) => {
    setIdWarn(NOT_ID.test(v));
    NOT_ID.lastIndex = 0;
    setUsername(v.replace(NOT_ID, ''));
  };

  const save = async () => {
    if (!NAME.test(name.trim())) return setErr('이름은 2~40자, 한글 · 영문 · 숫자로 적어 주세요');
    const renamed = !!user && username !== user.username;
    if ((!user || renamed) && !USERNAME.test(username)) return setErr('아이디(사번)은 영문과 숫자 1~20자로 적습니다');
    if (!user && !PASSWORD.test(pw)) return setErr('비밀번호는 8~20자, 영문 · 숫자 · 특수문자를 섞어야 합니다');
    if (!EMAIL.test(email.trim())) return setErr('이메일 형식을 확인해 주세요');
    if (!PHONE_DIGITS.test(phone)) return setErr("전화번호는 '-' 없이 숫자만 입력해 주세요");
    if (
      renamed &&
      !window.confirm(
        `아이디(사번)을 ${user.username} → ${username} 으로 바꿉니다.\n` +
          (isMe
            ? '저장하면 바로 로그아웃되고, 새 아이디(사번)로 다시 로그인해야 합니다.'
            : '바뀐 뒤 이 팀원은 새 아이디(사번)로 다시 로그인해야 합니다.'),
      )
    )
      return;
    try {
      if (user) {
        await updateUserAsync({
          userId: user.userId,
          body: {
            name: name.trim(),
            email: email.trim(),
            phoneNumber: phone,
            isActive: active,
            ...(role !== user.role ? { role } : {}),
          },
        });
        // 아이디는 맨 마지막에 — 내 아이디를 바꾸면 그 순간 내 토큰이 끊긴다
        if (renamed) {
          await changeUsernameAsync({ userId: user.userId, username });
          if (isMe) {
            authStoreApi.clearAuth();
            qc.removeQueries({ queryKey: ME_QUERY_KEY });
            navigate('/admin/login');
            return;
          }
        }
      } else {
        await createUserAsync({
          username,
          name: name.trim(),
          email: email.trim(),
          password: pw,
          phoneNumber: phone,
          role,
        });
        onCreated?.();
      }
      // 팀원별 업무의 사람 목록도 다시 받는다
      void qc.invalidateQueries({ queryKey: ['worknote'] });
      onClose();
    } catch (e) {
      setErr(worknoteErrorMessage(e));
    }
  };

  const fields = (
    <>
      <div className={s.fGrid} style={inline ? { padding: 0 } : undefined}>
        <label className={s.fL} htmlFor='acc-name'>
          이름
        </label>
        <input
          id='acc-name'
          className={s.input}
          value={name}
          autoFocus={!inline}
          maxLength={40}
          placeholder='예: 홍길동'
          onChange={(e) => setName(e.target.value)}
        />
        <span className={s.fL}>아이디(사번)</span>
        <div>
          <input
            className={`${s.input} ${s.mono}`}
            value={username}
            maxLength={20}
            placeholder={user ? undefined : '영문 · 숫자'}
            autoComplete='off'
            onChange={(e) => onId(e.target.value)}
          />
          {idWarn ? (
            <p className={s.idWarn}>{ID_WARN}</p>
          ) : (
            user &&
            username !== user.username && (
              <p className={s.note}>바꾸면 이 팀원은 새 아이디(사번)로 다시 로그인해야 합니다</p>
            )
          )}
        </div>
        {!user && (
          <>
            <span className={s.fL}>비밀번호</span>
            <div>
              <input
                type='password'
                className={s.input}
                value={pw}
                autoComplete='new-password'
                onChange={(e) => setPw(e.target.value)}
              />
              <p className={s.note}>8~20자, 영문 · 숫자 · 특수문자($@!%*?&)를 섞어서</p>
            </div>
          </>
        )}
        <label className={s.fL} htmlFor='acc-email'>
          이메일
        </label>
        <input
          id='acc-email'
          type='email'
          className={s.input}
          value={email}
          placeholder='name@witworldwide.com'
          onChange={(e) => setEmail(e.target.value)}
        />
        <label className={s.fL} htmlFor='acc-phone'>
          전화번호
        </label>
        <input
          id='acc-phone'
          type='tel'
          inputMode='numeric'
          className={s.input}
          value={phone}
          placeholder="01012345678 ('-' 없이)"
          onChange={(e) => setPhone(phoneDigits(e.target.value))}
        />
        <span className={s.fL}>권한</span>
        <div>
          <div className={`${s.seg} ${s.segDark}`}>
            <button
              type='button'
              className={role === 'ROLE_EMPLOYEE' ? s.on : ''}
              onClick={() => setRole('ROLE_EMPLOYEE')}
              disabled={isMe}
            >
              팀원
            </button>
            <button
              type='button'
              className={role === 'ROLE_ADMIN' ? s.on : ''}
              onClick={() => setRole('ROLE_ADMIN')}
              disabled={isMe}
            >
              관리자
            </button>
          </div>
          <p className={s.note}>
            {isMe
              ? '내 계정의 권한은 바꿀 수 없습니다'
              : role === 'ROLE_ADMIN'
                ? '팀원 계정 탭과 모든 팀원 정보를 볼 수 있습니다'
                : '업무노트와 관리자 웹을 쓰고, 팀원 계정 관리는 할 수 없습니다'}
          </p>
        </div>
        {user && (
          <>
            <span className={s.fL}>상태</span>
            <div>
              <div className={`${s.seg} ${s.segDark}`}>
                <button type='button' className={active ? s.on : ''} onClick={() => setActive(true)}>
                  사용 중
                </button>
                <button type='button' className={!active ? s.on : ''} onClick={() => setActive(false)}>
                  사용 안 함
                </button>
              </div>
              <p className={s.note}>
                {active
                  ? '로그인하고 업무노트를 쓸 수 있습니다'
                  : '로그인할 수 없고 팀원별로 조회에서 빠집니다. 쓴 업무는 남습니다'}
              </p>
            </div>
          </>
        )}
      </div>
      {err && (
        <p className={s.fErr} style={inline ? { margin: '8px 0 0' } : undefined}>
          {err}
        </p>
      )}
    </>
  );
  const buttons = (
    <>
      <button type='button' className={s.btn} onClick={onClose}>
        취소
      </button>
      <button
        type='button'
        className={`${s.btn} ${s.primary}`}
        onClick={save}
        disabled={creating || updating || renaming}
      >
        {user ? '저장' : '만들기'}
      </button>
    </>
  );

  if (inline)
    return (
      <section className={`${m.card} ${m.sec} ${m.editing}`}>
        <div className={m.sh}>
          <h2>계정</h2>
        </div>
        {fields}
        <div className={m.foot}>{buttons}</div>
      </section>
    );
  return (
    <WnModal title={user ? '팀원 계정 수정' : '팀원 계정 만들기'} onClose={onClose}>
      {fields}
      <div className={s.modalF}>
        <span className={s.spacer} />
        {buttons}
      </div>
    </WnModal>
  );
}
