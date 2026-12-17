/** 전화번호 표시 — 숫자만 남겨 000-0000-0000(11자리) · 02-0000-0000 · 000-000-0000 으로. 그 밖은 받은 그대로. */
export const normalizePhone = (v: string | number | null | undefined): string => {
  if (v == null || v === '') return '-';
  const d = String(v).replace(/\D/g, '');
  if (d.length === 11) return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
  if (d.startsWith('02') && (d.length === 9 || d.length === 10))
    return `02-${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
  if (d.length === 10) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  return String(v);
};

/** 전화번호 입력 — '-' 없이 숫자만(최대 11자리). 서버는 숫자 9~11자리만 받는다. */
export const phoneDigits = (v: string | null | undefined): string =>
  String(v ?? '').replace(/\D/g, '').slice(0, 11);

export const PHONE_DIGITS = /^\d{9,11}$/;
