import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useChangeMyPassword } from '../../hooks/user-api/useStaffProfile';
import { worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import { authStoreApi } from '../../stores/authStore';
import WnModal from './WnModal';
import m from './MyPage.module.css';
import s from './worknote.module.css';

// admin-be PasswordChangeRequest 와 같은 규칙
const RULES = [
  { label: '8~20자', ok: (v: string) => v.length >= 8 && v.length <= 20 },
  {
    label: '영문 · 숫자 · 특수문자($@!%*?&) 포함',
    ok: (v: string) => /[A-Za-z]/.test(v) && /\d/.test(v) && /[$@!%*?&]/.test(v),
  },
  { label: '쓸 수 있는 글자만(영문 · 숫자 · $@!%*?&)', ok: (v: string) => /^[A-Za-z\d$@!%*?&]*$/.test(v) },
];

/** 내 비밀번호 변경 — 바꾸면 서버가 이 계정의 모든 로그인을 끊으므로 새 비밀번호로 다시 로그인한다. */
export default function PasswordModal({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { mutateAsync, isPending } = useChangeMyPassword();
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);

  const allOk = RULES.every((r) => r.ok(next));
  const submit = async () => {
    setErr('');
    if (!cur) return setErr('현재 비밀번호를 입력해 주세요');
    if (!allOk) return setErr('새 비밀번호 규칙을 확인해 주세요');
    if (next === cur) return setErr('새 비밀번호가 현재 비밀번호와 같습니다');
    if (next !== again) return setErr('새 비밀번호 확인이 맞지 않습니다');
    try {
      await mutateAsync({ currentPassword: cur, newPassword: next });
      setDone(true);
    } catch (e) {
      setErr(worknoteErrorMessage(e));
    }
  };

  const relogin = () => {
    authStoreApi.clearAuth();
    qc.clear();
    navigate('/admin/login');
  };

  if (done) {
    return (
      <WnModal title='비밀번호를 바꿨습니다' onClose={relogin}>
        <p className={`${s.note} ${m.pwBody}`}>모든 기기에서 로그아웃됐습니다. 새 비밀번호로 다시 로그인해 주세요</p>
        <div className={s.modalF}>
          <span className={s.spacer} />
          <button type='button' className={`${s.btn} ${s.primary}`} onClick={relogin}>
            다시 로그인
          </button>
        </div>
      </WnModal>
    );
  }

  return (
    <WnModal title='비밀번호 변경' onClose={onClose}>
      <div className={m.pwBody}>
        <p className={s.note}>바꾸면 모든 기기에서 로그아웃되고, 새 비밀번호로 다시 로그인합니다</p>
        <label className={m.f}>
          <span className={m.fl}>현재 비밀번호</span>
          <input
            type='password'
            className={s.input}
            value={cur}
            autoFocus
            autoComplete='current-password'
            onChange={(e) => setCur(e.target.value)}
          />
        </label>
        <label className={m.f}>
          <span className={m.fl}>새 비밀번호</span>
          <input
            type='password'
            className={s.input}
            value={next}
            autoComplete='new-password'
            onChange={(e) => setNext(e.target.value)}
          />
          <span className={m.rule}>
            {RULES.map((r) => (
              <span key={r.label} className={next && r.ok(next) ? m.ok : ''}>
                {next && r.ok(next) ? '✓' : '·'} {r.label}
              </span>
            ))}
          </span>
        </label>
        <label className={m.f}>
          <span className={m.fl}>새 비밀번호 확인</span>
          <input
            type='password'
            className={s.input}
            value={again}
            autoComplete='new-password'
            onChange={(e) => setAgain(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void submit()}
          />
        </label>
      </div>
      {err && <p className={s.fErr}>{err}</p>}
      <div className={s.modalF}>
        <span className={s.spacer} />
        <button type='button' className={s.btn} onClick={onClose}>
          취소
        </button>
        <button type='button' className={`${s.btn} ${s.primary}`} onClick={submit} disabled={isPending}>
          변경
        </button>
      </div>
    </WnModal>
  );
}
