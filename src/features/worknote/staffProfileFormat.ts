/** 학력 구분·최종학위 고르기 */
export const DEGREES = ['고등학교', '전문학사', '학사', '석사', '박사'] as const;

/** yyyy-MM-dd → yyyy.MM.dd (없으면 null) */
export const dotDate = (d: string | null | undefined): string | null => (d ? d.replaceAll('-', '.') : null);
