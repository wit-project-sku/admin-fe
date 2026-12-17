import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import p from './ProjectsTab.module.css';
import s from './worknote.module.css';

export type View = 'day' | 'week' | 'month' | 'year';
const VIEWS: { v: View; label: string; key: string }[] = [
  { v: 'day', label: '일', key: 'D' },
  { v: 'week', label: '주', key: 'W' },
  { v: 'month', label: '월', key: 'M' },
  { v: 'year', label: '년', key: 'Y' },
];

/** 보기 고르기 — 구글 캘린더처럼 버튼 하나 + 메뉴. 단축키 D·W·M·Y */
export default function ViewMenu({
  view,
  weekends,
  onView,
  onWeekends,
}: {
  view: View;
  weekends: boolean;
  onView: (v: View) => void;
  onWeekends: (b: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) return;
      const hit = VIEWS.find((x) => x.key === e.key.toUpperCase());
      if (hit) onView(hit.v);
      if (e.key === 'Escape') setOpen(false);
    };
    const onDown = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onDown);
    };
  }, [onView]);

  return (
    <div className={p.vm} ref={box}>
      <button
        type='button'
        className={`${s.btn} ${p.vmBtn}`}
        aria-haspopup='menu'
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {VIEWS.find((x) => x.v === view)?.label}
        <ChevronDown className={s.icon} />
      </button>
      {open && (
        <div className={p.vmMenu} role='menu'>
          {VIEWS.map((x) => (
            <button
              key={x.v}
              type='button'
              role='menuitemradio'
              aria-checked={x.v === view}
              className={x.v === view ? p.vmOn : ''}
              onClick={() => {
                onView(x.v);
                setOpen(false);
              }}
            >
              <span>{x.label}</span>
              <kbd className={s.kbd}>{x.key}</kbd>
            </button>
          ))}
          <hr />
          <button
            type='button'
            role='menuitemcheckbox'
            aria-checked={weekends}
            disabled={view === 'day' || view === 'year'}
            onClick={() => onWeekends(!weekends)}
          >
            <span className={p.vmChk}>{weekends && <Check className={s.iconSm} />}</span>
            <span>주말 표시</span>
          </button>
        </div>
      )}
    </div>
  );
}
