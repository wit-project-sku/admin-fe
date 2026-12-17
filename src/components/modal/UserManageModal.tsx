import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { isAxiosError } from 'axios';
import {
  DropDownField,
  InputField,
  ModalContainer,
  ModalFooter,
  ModalHeader,
} from './ModalElements';
import { useCreateUser } from '../../hooks/user-api/useCreateUser';
import { useUpdateUser } from '../../hooks/user-api/useUpdateUser';
import { useGetUserById } from '../../hooks/user-api/useGetUserById';
import type { UserRow } from '../../features/users/userListMappers';
import type { AdminUserRole } from '../../hooks/user-api/useGetUsers';
import { canManageAllUsers, useGetMe } from '../../hooks/auth-api/useGetMe';
import { USER_ROLE_LABELS } from '../../features/users/userListConfig';
import { PHONE_DIGITS, phoneDigits } from '../../utils/normalizePhone';
import styles from './UserManageModal.module.css';

type UserFormState = {
  username: string;
  password: string;
  name: string;
  email: string;
  phoneNumber: string;
  role: AdminUserRole;
};

type FieldErrors = Partial<Record<keyof UserFormState, string>>;

function emptyForm(): UserFormState {
  return { username: '', password: '', name: '', email: '', phoneNumber: '', role: 'ROLE_USER' };
}

function extractApiErrorMessage(err: unknown): string | null {
  if (isAxiosError(err)) {
    const data = err.response?.data as { message?: unknown } | undefined;
    if (typeof data?.message === 'string' && data.message.trim()) return data.message.trim();
  }
  if (err instanceof Error && err.message.trim()) return err.message.trim();
  return null;
}

function validateForm(form: UserFormState, mode: 'create' | 'edit'): FieldErrors {
  const e: FieldErrors = {};
  if (!form.username.trim()) e.username = '아이디를 입력해 주세요.';
  if (mode === 'create' && !form.password.trim()) e.password = '비밀번호를 입력해 주세요.';
  if (mode === 'create' && form.password.trim() && form.password.trim().length < 6)
    e.password = '비밀번호는 최소 6자 이상이어야 합니다.';
  if (!form.name.trim()) e.name = '이름을 입력해 주세요.';
  if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
    e.email = '올바른 이메일 형식을 입력해 주세요.';
  if (!PHONE_DIGITS.test(form.phoneNumber))
    e.phoneNumber = "전화번호는 '-' 없이 숫자 9~11자리로 입력해 주세요.";
  return e;
}

function ApiErrorMessageBody({ text }: { text: string }): ReactNode {
  const parts = text
    .split(/\s*\/\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length <= 1) {
    return <p className={styles.apiErrorText}>{text}</p>;
  }
  return (
    <ul className={styles.apiErrorList}>
      {parts.map((p, i) => (
        <li key={`${i}-${p}`} className={styles.apiErrorListItem}>
          {p}
        </li>
      ))}
    </ul>
  );
}

/** 관리자·개발자가 줄 수 있는 역할. 개발자 역할은 화면에서 주지 않는다. */
const ROLE_OPTIONS = [
  { value: 'ROLE_USER', label: '일반 사용자' },
  { value: 'ROLE_EMPLOYEE', label: '팀원' },
  { value: 'ROLE_ADMIN', label: '관리자' },
];

/** 팀원은 입점사(ROLE_USER) 계정만 만들고 고친다(다른 역할은 서버가 403). */
const EMPLOYEE_ROLE_OPTIONS = [{ value: 'ROLE_USER', label: '일반 사용자' }];

type UserManageModalProps = {
  open: boolean;
  mode: 'create' | 'edit';
  user: UserRow | null;
  onClose: () => void;
  onSuccess: () => void;
};

export default function UserManageModal({ open, mode, user, onClose, onSuccess }: UserManageModalProps) {
  const { createUserAsync } = useCreateUser();
  const { updateUserAsync } = useUpdateUser();
  const { data: me } = useGetMe();

  const editUserId = open && mode === 'edit' ? (user?.userId ?? null) : null;
  const { data: userDetail, isLoading: detailLoading } = useGetUserById(editUserId);

  const [form, setForm] = useState<UserFormState>(emptyForm);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [apiErrorMessage, setApiErrorMessage] = useState<string | null>(null);

  // 회사 계정(직원·관리자·개발자) 비밀번호는 만든 뒤에는 본인만 바꾼다 — 서버도 403(USER4013). 입점사 계정만 여기서 바꾼다.
  const savedRole = (userDetail ?? user)?.role;
  const passwordLocked = mode === 'edit' && !!savedRole && savedRole !== 'ROLE_USER';

  const baseRoleOptions = canManageAllUsers(me?.role) ? ROLE_OPTIONS : EMPLOYEE_ROLE_OPTIONS;
  // 목록에 없는 역할의 계정(예: 개발자)을 고칠 때도 현재 역할이 그대로 보이게 넣어 둔다.
  const roleOptions = baseRoleOptions.some((o) => o.value === form.role)
    ? baseRoleOptions
    : [...baseRoleOptions, { value: form.role, label: USER_ROLE_LABELS[form.role] ?? form.role }];

  useEffect(() => {
    if (!open) return;
    if (mode === 'create') {
      setForm(emptyForm());
      setFieldErrors({});
      setApiErrorMessage(null);
    }
  }, [open, mode]);

  useEffect(() => {
    if (!open || mode !== 'edit') return;
    const source = userDetail ?? user;
    if (!source) return;
    setForm({
      username: source.username,
      password: '',
      name: source.name,
      email: source.email,
      phoneNumber: phoneDigits(source.phoneNumber),
      role: (source.role as AdminUserRole) ?? 'ROLE_USER',
    });
    setFieldErrors({});
    setApiErrorMessage(null);
  }, [open, mode, userDetail, user]);

  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (apiErrorMessage) {
        setApiErrorMessage(null);
        return;
      }
      onClose?.();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose, apiErrorMessage]);

  if (!open) return null;

  const clearError = (key: keyof FieldErrors) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = async (e?: FormEvent) => {
    e?.preventDefault();
    const errors = validateForm(form, mode);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setSaving(true);
    try {
      if (mode === 'create') {
        await createUserAsync({
          username: form.username.trim(),
          password: form.password.trim(),
          name: form.name.trim(),
          email: form.email.trim(),
          phoneNumber: form.phoneNumber.trim(),
          role: form.role,
        });
      } else if (user?.userId != null) {
        await updateUserAsync({
          userId: user.userId,
          body: {
            name: form.name.trim(),
            email: form.email.trim(),
            phoneNumber: form.phoneNumber.trim(),
            role: form.role,
            ...(form.password.trim() && !passwordLocked ? { password: form.password.trim() } : {}),
          },
        });
      }
      onSuccess?.();
    } catch (err) {
      const msg = extractApiErrorMessage(err);
      setApiErrorMessage(msg ?? '저장에 실패했습니다. 입력값과 네트워크를 확인해 주세요.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <ModalContainer>
        <ModalHeader title={mode === 'create' ? '사용자 등록' : '사용자 수정'} onClose={onClose} />
        {detailLoading ? (
          <div style={{ padding: '60px', textAlign: 'center', color: '#94a3b8' }}>불러오는 중...</div>
        ) : (
          <form style={{ display: 'contents' }} onSubmit={handleSubmit}>
            <div className={styles.body}>
              <InputField
                label="아이디 (로그인 ID)"
                required
                error={fieldErrors.username}
                placeholder="영문, 숫자 조합"
                value={form.username}
                disabled={mode === 'edit'}
                onChange={(e) => { clearError('username'); setForm({ ...form, username: e.target.value }); }}
              />
              {!passwordLocked && (
              <InputField
                label={mode === 'edit' ? '새 비밀번호 (변경 시만 입력)' : '비밀번호'}
                required={mode === 'create'}
                type="password"
                error={fieldErrors.password}
                placeholder={mode === 'edit' ? '변경하지 않으려면 비워두세요' : '최소 6자 이상'}
                value={form.password}
                onChange={(e) => { clearError('password'); setForm({ ...form, password: e.target.value }); }}
              />
              )}
              <InputField
                label="이름"
                required
                error={fieldErrors.name}
                placeholder="홍길동"
                value={form.name}
                onChange={(e) => { clearError('name'); setForm({ ...form, name: e.target.value }); }}
              />
              <InputField
                label="이메일"
                type="email"
                error={fieldErrors.email}
                placeholder="example@email.com"
                value={form.email}
                onChange={(e) => { clearError('email'); setForm({ ...form, email: e.target.value }); }}
              />
              <InputField
                label="전화번호"
                type="tel"
                inputMode="numeric"
                error={fieldErrors.phoneNumber}
                placeholder="01012345678 ('-' 없이)"
                value={form.phoneNumber}
                onChange={(e) => { clearError('phoneNumber'); setForm({ ...form, phoneNumber: phoneDigits(e.target.value) }); }}
              />
              <DropDownField
                label="역할"
                required
                options={roleOptions}
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as AdminUserRole })}
              />
            </div>
            <ModalFooter
              onCancel={onClose}
              cancelText="취소"
              onSubmit={handleSubmit}
              submitText={saving ? '처리 중...' : mode === 'create' ? '사용자 등록' : '수정 완료'}
              isLoading={saving}
            />
          </form>
        )}
      </ModalContainer>
      {apiErrorMessage ? (
        <div
          className={styles.apiErrorOverlay}
          onClick={() => setApiErrorMessage(null)}
          role="presentation"
        >
          <div
            className={styles.apiErrorModal}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="입력 확인"
          >
            <ModalHeader title="입력 확인" onClose={() => setApiErrorMessage(null)} />
            <div className={styles.apiErrorBody}>
              <ApiErrorMessageBody text={apiErrorMessage} />
            </div>
            <ModalFooter cancelText="확인" onCancel={() => setApiErrorMessage(null)} />
          </div>
        </div>
      ) : null}
    </>
  );
}
