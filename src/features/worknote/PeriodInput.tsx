import s from './worknote.module.css';
import c from './PeriodInput.module.css';

/**
 * 기간 고르기 — 연·월은 고르기만, 점(.)과 물결(~)은 고정 글자로 보여 준다.
 * 저장 값은 '2015.03 ~ 2019.02' / '2024.03 ~ 현재' 문자열(서버 칸은 그대로 글자).
 * 형식이 다른 옛 값은 빈 칸으로 열고 아래에 원래 글자를 보여 준다.
 */
type Parts = { y1: string; m1: string; y2: string; m2: string };

const NOW = '현재';
const PATTERN = /^\s*(\d{4})\.(\d{1,2})\s*[~–-]\s*(?:(\d{4})\.(\d{1,2})|현재)\s*$/;
const THIS_YEAR = Number(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Seoul', year: 'numeric' }).format(new Date()));
const YEARS = Array.from({ length: THIS_YEAR - 1960 + 1 }, (_, i) => String(THIS_YEAR - i));
const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));

/** 고르는 중인 값(일부만 고름) — 'YYYY.MM ~ YYYY.MM' 에서 칸이 빈 모양 */
const PARTIAL = /^(\d{4})?\.(\d{2})? ~ (?:(\d{4})?\.(\d{2})?|(현재))$/;

function parse(v: string | null): Parts | null {
  if (!v || !v.trim()) return { y1: '', m1: '', y2: '', m2: '' };
  const q = PARTIAL.exec(v);
  if (q) return { y1: q[1] ?? '', m1: q[2] ?? '', y2: q[5] ?? q[3] ?? '', m2: q[4] ?? '' };
  const r = PATTERN.exec(v);
  if (!r) return null;
  const mm = (x?: string) => (x ? x.padStart(2, '0') : '');
  return { y1: r[1], m1: mm(r[2]), y2: r[3] ?? NOW, m2: mm(r[4]) };
}

/** 다 비면 '', 일부만 고르면 빈 칸이 있는 모양 그대로(저장 전에 periodIncomplete 로 막는다) */
function format(p: Parts): string {
  if (!p.y1 && !p.m1 && !p.y2 && !p.m2) return '';
  const end = p.y2 === NOW ? NOW : `${p.y2}.${p.m2}`;
  return `${p.y1}.${p.m1} ~ ${end}`;
}

/** 일부만 고른 기간 — 저장하지 않고 다 고르라고 알린다 */
export const periodIncomplete = (v: string | null): boolean => {
  if (!v) return false;
  const q = PARTIAL.exec(v);
  if (!q) return false;
  return !q[1] || !q[2] || (!q[5] && (!q[3] || !q[4]));
};

export default function PeriodInput({ value, onChange }: { value: string | null; onChange: (v: string) => void }) {
  const parsed = parse(value);
  const p = parsed ?? { y1: '', m1: '', y2: '', m2: '' };
  const set = (k: keyof Parts) => (e: React.ChangeEvent<HTMLSelectElement>) => {
    const next = { ...p, [k]: e.target.value };
    if (k === 'y2' && e.target.value === NOW) next.m2 = '';
    onChange(format(next));
  };
  const sel = (k: keyof Parts, list: string[], ph: string, label: string, extra?: string) => (
    <select
      className={`${s.input} ${c.sel} ${k[0] === 'y' ? c.year : ''} ${p[k] ? '' : c.empty}`}
      value={p[k]}
      onChange={set(k)}
      aria-label={label}
    >
      <option value=''>{ph}</option>
      {extra && <option value={extra}>{extra}</option>}
      {list.map((x) => (
        <option key={x} value={x}>
          {x}
        </option>
      ))}
    </select>
  );
  return (
    <div className={c.wrap}>
      <div className={c.row}>
        {sel('y1', YEARS, '년', '시작 연도')}
        <span className={c.sep}>.</span>
        {sel('m1', MONTHS, '월', '시작 월')}
        <span className={c.tilde}>~</span>
        {sel('y2', YEARS, '년', '끝 연도', NOW)}
        {p.y2 !== NOW && (
          <>
            <span className={c.sep}>.</span>
            {sel('m2', MONTHS, '월', '끝 월')}
          </>
        )}
      </div>
      {!parsed && value && <span className={c.old}>기존 입력: {value}</span>}
    </div>
  );
}
