import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Plus, X } from 'lucide-react';
import type { WnPerson } from '../../hooks/worknote-api/worknoteTypes';
import { Avatar } from './worknoteDisplay';
import p from './PeoplePicker.module.css';
import s from './worknote.module.css';

/** 바깥을 누르거나 Esc 로 닫는 펼침 메뉴 */
function useMenu() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return { open, setOpen, box };
}

const label = (x: WnPerson) => (x.titleName !== x.name ? `${x.name} · ${x.titleName}` : x.name);

/** 담당 고르기 — 최고관리자만. 고른 사람이 기록·진행률을 맡는다 */
export function OwnerSelect({
  people,
  value,
  meId,
  onChange,
}: {
  people: WnPerson[];
  value: number;
  meId: number;
  onChange: (id: number) => void;
}) {
  const { open, setOpen, box } = useMenu();
  const cur = people.find((x) => x.userId === value);
  return (
    <div className={p.sel} ref={box}>
      <button
        type='button'
        className={`${s.input} ${p.btn}`}
        aria-haspopup='listbox'
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className={p.who}>
          <Avatar name={cur?.name ?? '?'} />
          {cur ? label(cur) : '담당을 고르세요'}
          {value === meId && <span className={p.me}>나</span>}
        </span>
        <ChevronDown className={s.icon} />
      </button>
      {open && (
        <div className={p.menu} role='listbox'>
          {people.map((x) => (
            <button
              key={x.userId}
              type='button'
              role='option'
              aria-selected={x.userId === value}
              className={x.userId === value ? p.on : ''}
              onClick={() => {
                onChange(x.userId);
                setOpen(false);
              }}
            >
              <span className={p.chk}>{x.userId === value && <Check className={s.iconSm} />}</span>
              {label(x)}
              {x.userId === meId && <span className={p.me}>나</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** 공동 작업자 — 여러 명. 담당은 목록에서 뺀다 */
export function MembersPicker({
  people,
  ownerId,
  value,
  disabled,
  onChange,
}: {
  people: WnPerson[];
  ownerId: number;
  value: number[];
  disabled?: boolean;
  onChange: (ids: number[]) => void;
}) {
  const { open, setOpen, box } = useMenu();
  const chosen = value.map((id) => people.find((x) => x.userId === id)).filter((x): x is WnPerson => !!x);
  const left = people.filter((x) => x.userId !== ownerId && !value.includes(x.userId));
  return (
    <div className={p.sel} ref={box}>
      <div className={p.chips}>
        {chosen.map((x) => (
          <span key={x.userId} className={p.chip}>
            {label(x)}
            {!disabled && (
              <button
                type='button'
                title={`${x.name} 빼기`}
                onClick={() => onChange(value.filter((id) => id !== x.userId))}
              >
                <X className={s.iconSm} />
              </button>
            )}
          </span>
        ))}
        {!disabled && left.length > 0 && (
          <button type='button' className={p.add} aria-expanded={open} onClick={() => setOpen(!open)}>
            <Plus className={s.iconSm} />
            사람 추가
          </button>
        )}
        {chosen.length === 0 && disabled && <span className={s.note}>없음</span>}
      </div>
      {open && (
        <div className={p.menu} role='listbox' aria-multiselectable>
          {left.map((x) => (
            <button
              key={x.userId}
              type='button'
              role='option'
              aria-selected={false}
              onClick={() => {
                onChange([...value, x.userId]);
                setOpen(false);
              }}
            >
              <span className={p.chk} />
              {label(x)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** 상세 보기의 참가자 — 담당 먼저, 공동 작업자 이어서 */
export function Participants({
  ownerName,
  ownerTitleName,
  members,
  assignedByName,
}: {
  ownerName: string | null;
  ownerTitleName: string | null;
  members: WnPerson[];
  assignedByName?: string | null;
}) {
  const nick = (name: string, t: string | null) => (t && t !== name ? <span className={p.nick}>{t}</span> : null);
  return (
    <div className={p.part}>
      <span className={p.partH}>
        참가자 <span className={s.num}>{members.length + 1}명</span>
        {assignedByName && <span className={p.assigned}>{assignedByName} 님이 지정</span>}
      </span>
      <ul className={p.partList}>
        <li>
          <Avatar name={ownerName ?? '?'} />
          <span className={p.pname}>
            {ownerName ?? '알 수 없음'}
            {ownerName && nick(ownerName, ownerTitleName)}
          </span>
          <span className={p.role}>담당</span>
        </li>
        {members.map((m) => (
          <li key={m.userId}>
            <Avatar name={m.name} />
            <span className={p.pname}>
              {m.name}
              {nick(m.name, m.titleName)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
