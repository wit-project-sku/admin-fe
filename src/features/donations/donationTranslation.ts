/**
 * 기부 캠페인·단체·학교 글의 번역(한국어 외 7개 언어).
 *
 * 서버(admin-be V239)는 한국어 원문을 기존 칸(name·description…)에 두고, 번역만 `*I18n` 으로 받는다.
 * 응답의 `*I18n` 은 8개 언어 모두 채워져 오는데, 번역이 없는 언어는 **한국어로 채워진 값**이다 —
 * 폼에 불러올 때 한국어와 같은 값은 "번역 없음"으로 비운다(그대로 두면 저장할 때 한국어가 번역으로 굳는다).
 */

/** 번역 입력 언어. 의상·상점 모달과 같은 순서(관리자가 화면을 오갈 때 칸 위치가 같게). */
export const TRANSLATION_LANGS = [
  { key: 'en', label: '영어 (EN)' },
  { key: 'jp', label: '일본어 (JP)' },
  { key: 'ch', label: '중국어 (CH)' },
  { key: 'vn', label: '베트남어 (VN)' },
  { key: 'id', label: '인도네시아어 (ID)' },
  { key: 'th', label: '태국어 (TH)' },
  { key: 'ru', label: '러시아어 (RU)' },
] as const;

export type TranslationLang = (typeof TRANSLATION_LANGS)[number]['key'];

/** 한 칸의 번역 묶음 — 요청 `*I18n` 과 같은 모양. */
export type Translation = Record<TranslationLang, string>;

/** 응답 `*I18n` — 8개 언어(kr 포함), 번역이 없는 언어는 한국어. 옛 서버면 없음. */
export type LocalizedText = { kr: string } & Translation;

export function emptyTranslation(): Translation {
  return { en: '', jp: '', ch: '', vn: '', id: '', th: '', ru: '' };
}

/** 응답 → 폼. 한국어로 채워진(=번역 없는) 언어는 빈칸으로. */
export function translationFromResponse(text: LocalizedText | null | undefined): Translation {
  const out = emptyTranslation();
  if (!text) return out;
  for (const { key } of TRANSLATION_LANGS) {
    const v = text[key] ?? '';
    out[key] = v === text.kr ? '' : v;
  }
  return out;
}

/** 폼 → 요청. 앞뒤 공백만 자른다(빈 칸은 서버가 지운다). */
export function translationToRequest(t: Translation): Translation {
  const out = emptyTranslation();
  for (const { key } of TRANSLATION_LANGS) out[key] = t[key].trim();
  return out;
}

/** 이 언어에 채운 칸 수 / 전체 칸 수 — 탭에 표시. */
export function filledCount(values: Translation[], lang: TranslationLang): number {
  return values.filter((t) => t[lang].trim()).length;
}
