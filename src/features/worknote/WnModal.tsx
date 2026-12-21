import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import s from './worknote.module.css';

type Props = { title?: string; onClose: () => void; wide?: boolean; className?: string; children: ReactNode };

/** 업무노트 창 — 바깥을 누르거나 Esc 로 닫는다. */
export default function WnModal({ title, onClose, wide = false, className = '', children }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className={s.modalBack} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`${s.modal} ${wide ? s.modalWide : ''} ${className}`} role='dialog' aria-label={title}>
        {title && (
          <div className={s.modalH}>
            <h2>{title}</h2>
            <button type='button' className={s.iconBtn} onClick={onClose} title='닫기'>
              <X className={s.icon} />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
