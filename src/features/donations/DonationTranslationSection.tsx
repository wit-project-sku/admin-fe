import { useState } from 'react';
import styles from './DonationTranslationSection.module.css';
import {
  TRANSLATION_LANGS,
  filledCount,
  type Translation,
  type TranslationLang,
} from './donationTranslation';

export type TranslationFieldDef = {
  /** 폼 안에서 이 칸을 가리키는 이름(예: 'name', 'effects.0'). */
  key: string;
  label: string;
  /** 한국어 원문 — 번역할 글로 칸 위에 보여 준다. */
  korean: string;
  multiline?: boolean;
};

type Props = {
  fields: TranslationFieldDef[];
  values: Record<string, Translation>;
  onChange: (key: string, lang: TranslationLang, value: string) => void;
};

/**
 * 번역 입력 — 언어 탭을 고르면 그 언어의 칸들이 한국어 원문과 함께 나온다.
 * 칸이 여러 개(캠페인 7칸 × 7개 언어)라 한 번에 펼치지 않는다. 빈 칸은 키오스크에서 한국어로 보인다.
 */
export default function DonationTranslationSection({ fields, values, onChange }: Props) {
  const [lang, setLang] = useState<TranslationLang>('en');
  const all = fields.map((f) => values[f.key]);

  return (
    <div className={styles.section}>
      <div className={styles.header}>
        <span className={styles.label}>번역</span>
        <span className={styles.hint}>비워 둔 칸은 키오스크에서 한국어로 보입니다.</span>
      </div>

      <div className={styles.tabs} role='tablist'>
        {TRANSLATION_LANGS.map(({ key, label }) => {
          const n = filledCount(all, key);
          return (
            <button
              key={key}
              type='button'
              role='tab'
              aria-selected={lang === key}
              className={lang === key ? `${styles.tab} ${styles.tabActive}` : styles.tab}
              onClick={() => setLang(key)}
            >
              {label}
              <span className={n === fields.length ? styles.countDone : styles.count}>
                {n}/{fields.length}
              </span>
            </button>
          );
        })}
      </div>

      <div className={styles.fields}>
        {fields.map((f) => (
          <label key={f.key} className={styles.field}>
            <span className={styles.fieldLabel}>{f.label}</span>
            <span className={styles.korean}>{f.korean.trim() ? f.korean : '(한국어 원문 없음)'}</span>
            {f.multiline ? (
              <textarea
                className={styles.input}
                rows={3}
                value={values[f.key][lang]}
                onChange={(e) => onChange(f.key, lang, e.target.value)}
              />
            ) : (
              <input
                type='text'
                className={styles.input}
                value={values[f.key][lang]}
                onChange={(e) => onChange(f.key, lang, e.target.value)}
              />
            )}
          </label>
        ))}
      </div>
    </div>
  );
}
