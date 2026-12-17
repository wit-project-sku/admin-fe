import { addMonths, isWeekend, lastOfMonth } from './worknoteDates';

/** 타임라인 칸 — 일·주·월 보기는 하루, 년 보기는 한 달 */
export type Col = { from: string; to: string; key: string };

/** 보기에 맞는 칸 목록 */
export const buildCols = (view: 'day' | 'week' | 'month' | 'year', from: string, weekends: boolean): Col[] => {
  if (view === 'year') {
    return Array.from({ length: 12 }, (_, i) => {
      const m = addMonths(from, i);
      return { from: m, to: lastOfMonth(m), key: m };
    });
  }
  const len = view === 'day' ? 1 : view === 'week' ? 7 : +lastOfMonth(from).slice(8);
  const out: Col[] = [];
  for (let i = 0; i < len; i++) {
    const d = new Date(`${from}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    const ds = d.toISOString().slice(0, 10);
    if (view !== 'day' && !weekends && isWeekend(ds)) continue;
    out.push({ from: ds, to: ds, key: ds });
  }
  return out;
};
