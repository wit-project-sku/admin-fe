import type { StaffProfile } from '../../hooks/user-api/useStaffProfile';

/** 학력 구분 고르기 */
export const DEGREES = ['고등학교', '전문학사', '학사', '석사', '박사'] as const;

/** yyyy-MM-dd → yyyy.MM.dd (없으면 null) */
export const dotDate = (d: string | null | undefined): string | null => (d ? d.replaceAll('-', '.') : null);

/** 마지막 수정 — '마지막 수정 · 김두환 2026.12.21 14:02' */
export function lastEditedText(p: Pick<StaffProfile, 'lastEditedByName' | 'lastEditedAt'>): string | null {
  if (!p.lastEditedByName || !p.lastEditedAt) return null;
  const [d, t] = p.lastEditedAt.split('T');
  return `마지막 수정 · ${p.lastEditedByName} ${dotDate(d)} ${t.slice(0, 5)}`;
}

/** 기간 보이기 — 옛 값의 '–'·'-' 도 '~' 로 맞춘다(저장 값은 그대로) */
export const periodText = (v: string | null | undefined): string => (v ? v.replace(/\s*[–~-]\s*/, ' ~ ') : '');
