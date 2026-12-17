import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useCreateUser } from '../../hooks/user-api/useCreateUser';
import type { AdminUserRole, UserListItem } from '../../hooks/user-api/useGetUsers';
import { useUpdateUser } from '../../hooks/user-api/useUpdateUser';
import { worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import WnModal from './WnModal';
import { PHONE_DIGITS, phoneDigits } from '@/utils/normalizePhone';
import s from './worknote.module.css';

// admin-be SignUpRequest 와 같은 규칙
const NAME = /^[A-Za-z가-힣0-9 ]{2,20}$/;
const USERNAME = /^[A-Za-z0-9]{4,20}$/;
const PASSWORD = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[$@!%*?&])[A-Za-z\d$@!%*?&]{8,20}$/;
const EMAIL = /^\S+@\S+\.\S+$/;

/** 관리자 정원 — admin-be UserServiceImpl.MAX_ADMINS 와 같게 */
export const MAX_ADMINS = 2;

type Props = {
  user?: UserListItem;
  /** 삭제하지 않은 관리자 수(사용 안 함 포함) */
  adminCount: number;
  /** 로그인한 내 계정 id — 내 권한은 바꿀 수 없다 */
  meId?: number;
  onClose: () => void;
  onCreated?: () => void;
};

/** 팀원 계정 만들기·고치기 — 권한은 팀원·관리자(관리자는 2명까지, 내 권한은 못 바꿈). 아이디는 바꿀 수 없다. */
export default function AccountFormModal({ user, adminCount, meId, onClose, onCreated }: Props) {
  const qc = useQueryClient();
  const { createUserAsync, isPending: creating } = useCreateUser();
  const { updateUserAsync, isPending: updating } = useUpdateUser();
  const [name, setName] = useState(user?.name ?? '');
  const [username, setUsername] = useState(user?.username ?? '');
  const [pw, setPw] = useState('');
  const [pwOpen, setPwOpen] = useState(!user);
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(phoneDigits(user?.phoneNumber));
  const [active, setActive] = useState(user?.isActive ?? true);
  const [role, setRole] = useState<AdminUserRole>(user?.role ?? 'ROLE_EMPLOYEE');
  const isMe = !!user && user.userId === meId;
  const seatFull = adminCount >= MAX_ADMINS && user?.role !== 'ROLE_ADMIN';
  const [err, setErr] = useState('');

  const save = async () => {
    if (!NAME.test(name.trim())) return setErr('이름은 2~20자, 한글 · 영문 · 숫자로 적어 주세요');
    if (!user && !USERNAME.test(username)) return setErr('아이디는 영문 · 숫자 4~20자입니다');
    if ((!user || pw) && !PASSWORD.test(pw)) return setErr('비밀번호는 8~20자, 영문 · 숫자 · 특수문자를 섞어야 합니다');
    if (!EMAIL.test(email.trim())) return setErr('이메일 형식을 확인해 주세요');
    if (!PHONE_DIGITS.test(phone)) return setErr("전화번호는 '-' 없이 숫자만 입력해 주세요");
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
            ...(pw ? { password: pw } : {}),
          },
        });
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

  return (
    <WnModal title={user ? '팀원 계정 수정' : '팀원 계정 만들기'} onClose={onClose}>
      <div className={s.fGrid}>
        <label className={s.fL} htmlFor='acc-name'>
          이름
        </label>
        <input
          id='acc-name'
          className={s.input}
          value={name}
          autoFocus
          placeholder='예: 홍길동'
          onChange={(e) => setName(e.target.value)}
        />
        <span className={s.fL}>아이디</span>
        {user ? (
          <div className={s.fFixed}>
            <span className={s.mono}>{user.username}</span>
            <span className={s.note}>아이디는 바꿀 수 없습니다</span>
          </div>
        ) : (
          <input
            className={`${s.input} ${s.mono}`}
            value={username}
            placeholder='영문 · 숫자 4~20자'
            autoComplete='off'
            onChange={(e) => setUsername(e.target.value)}
          />
        )}
        <span className={s.fL}>비밀번호</span>
        {pwOpen ? (
          <div>
            <input
              type='password'
              className={s.input}
              value={pw}
              autoComplete='new-password'
              autoFocus={!!user}
              onChange={(e) => setPw(e.target.value)}
            />
            <p className={s.note}>
              8~20자, 영문 · 숫자 · 특수문자($@!%*?&)를 섞어서{user ? ' · 비워 두면 그대로' : ''}
            </p>
          </div>
        ) : (
          <div>
            <button type='button' className={s.btn} onClick={() => setPwOpen(true)}>
              <KeyRound className={s.icon} />
              비밀번호 새로 정하기
            </button>
          </div>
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
              disabled={isMe || seatFull}
            >
              관리자
            </button>
          </div>
          <p className={s.note}>
            {isMe
              ? '내 계정의 권한은 바꿀 수 없습니다'
              : seatFull
                ? `관리자는 ${MAX_ADMINS}명까지 둘 수 있습니다 · 지금 ${adminCount}명`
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
      {err && <p className={s.fErr}>{err}</p>}
      <div className={s.modalF}>
        <span className={s.spacer} />
        <button type='button' className={s.btn} onClick={onClose}>
          취소
        </button>
        <button type='button' className={`${s.btn} ${s.primary}`} onClick={save} disabled={creating || updating}>
          {user ? '저장' : '만들기'}
        </button>
      </div>
    </WnModal>
  );
}
