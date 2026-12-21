/** 업무노트 날짜 도우미 — 날짜는 전부 KST 기준 'YYYY-MM-DD' 문자열로 다룬다. */

const KST_DATE = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' });

export const todayKst = (): string => KST_DATE.format(new Date());

const toDate = (s: string) => new Date(`${s}T00:00:00Z`);
const toStr = (d: Date) => d.toISOString().slice(0, 10);

export const addDays = (s: string, n: number): string => {
  const d = toDate(s);
  d.setUTCDate(d.getUTCDate() + n);
  return toStr(d);
};

export const daysBetween = (a: string, b: string): number =>
  Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86400000);

/** 주는 월요일에 시작한다 */
export const mondayOf = (s: string): string => addDays(s, -((toDate(s).getUTCDay() + 6) % 7));

export const firstOfMonth = (s: string): string => `${s.slice(0, 7)}-01`;
export const firstOfYear = (s: string): string => `${s.slice(0, 4)}-01-01`;
export const addMonths = (s: string, n: number): string => {
  const d = toDate(firstOfMonth(s));
  d.setUTCMonth(d.getUTCMonth() + n);
  return toStr(d);
};
export const lastOfMonth = (s: string): string => addDays(addMonths(s, 1), -1);
export const isWeekend = (s: string): boolean => [0, 6].includes(toDate(s).getUTCDay());

/** 12.16 */
export const fmtMd = (s: string): string => `${+s.slice(5, 7)}.${+s.slice(8, 10)}`;

export const dow = (s: string): string => '일월화수목금토'[toDate(s).getUTCDay()];

/** 12.16 (화) */
export const dayLabel = (s: string): string => `${fmtMd(s)} (${dow(s)})`;

/** 2026년 12월 14일 – 27일 처럼 겹치는 부분은 뺀다 */
export const rangeLabel = (from: string, to: string): string => {
  const [y1, m1, d1] = from.split('-').map(Number);
  const [y2, m2, d2] = to.split('-').map(Number);
  if (y1 !== y2) return `${y1}년 ${m1}월 ${d1}일 – ${y2}년 ${m2}월 ${d2}일`;
  if (m1 !== m2) return `${y1}년 ${m1}월 ${d1}일 – ${m2}월 ${d2}일`;
  return `${y1}년 ${m1}월 ${d1}일 – ${d2}일`;
};

/** 2026년 12월 16일 화요일 */
export const longDate = (s: string): string => {
  const [y, m, d] = s.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일 ${dow(s)}요일`;
};

/** 쉬는 날 = 주말 + 공휴일·회사 휴무(서버 /holidays) */
export type HolidayMap = Map<string, string>;
export const isOff = (s: string, hol: HolidayMap): boolean => isWeekend(s) || hol.has(s);

/** 업무를 적을 수 있는 날 = 오늘부터 6일 전까지, 프로젝트 기간 안의 업무일(최근 날 먼저) */
export const writableDays = (p: { startDate: string; endDate: string }, today: string, hol: HolidayMap): string[] =>
  [0, 1, 2, 3, 4, 5, 6]
    .map((i) => addDays(today, -i))
    .filter((d) => d >= p.startDate && d <= p.endDate && !isOff(d, hol));
