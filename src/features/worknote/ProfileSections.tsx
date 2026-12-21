import { createContext, useContext, useState, type ReactNode } from 'react';
import { Plus, X } from 'lucide-react';
import type { MyProfileBody, StaffCareer, StaffEducation, StaffProfile } from '../../hooks/user-api/useStaffProfile';
import { worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import { normalizePhone, phoneDigits } from '@/utils/normalizePhone';
import { DEGREES, dotDate, periodText } from './staffProfileFormat';
import m from './MyPage.module.css';
import s from './worknote.module.css';
import PeriodInput, { periodIncomplete } from './PeriodInput';

type Section = 'basic' | 'skills' | 'edu' | 'career' | 'lang';

const PHONE = /^\d{9,11}$/;
const EMAIL = /^\S+@\S+\.\S+$/;

/** 저장 방법 — 마이페이지는 내 정보, 팀원 계정 창은 그 팀원 정보. contact = 기본 정보에 전화번호·이메일을 둘지(팀원 계정 창은 계정 묶음에 있어 뺀다) */
export type ProfileSaver = { save: (body: MyProfileBody) => Promise<unknown>; busy: boolean; contact: boolean };
const SaverCtx = createContext<ProfileSaver | null>(null);
export const ProfileSaverProvider = SaverCtx.Provider;
function useProfileSaver(): ProfileSaver {
  const v = useContext(SaverCtx);
  if (!v) throw new Error('ProfileSaverProvider 안에서만 쓴다');
  return v;
}

/** 팀원 정보 묶음(기본 정보·역량·학력·경력·어학) — 한 번에 한 묶음만 고친다. 본인(마이페이지)과 관리자(팀원 계정 창)가 같이 쓴다. */
export function ProfileSections({ p }: { p: StaffProfile }) {
  const [editing, setEditing] = useState<Section | null>(null);
  const { contact } = useProfileSaver();
  const edit = (sec: Section) => () => setEditing(sec);
  const done = () => setEditing(null);
  const props = { p, onDone: done };
  return (
    <>
      {editing === 'basic' ? (
        <BasicForm {...props} />
      ) : (
        <Sec title='기본 정보' onEdit={edit('basic')} locked={!!editing} todo={p.missing.includes('생년월일')}>
          <div className={m.grid}>
            <F label='닉네임' v={p.nickname} />
            <F label='생년월일' v={dotDate(p.birthDate)} num />
            {contact && <F label='전화번호' v={p.phoneNumber ? normalizePhone(p.phoneNumber) : null} num />}
            {contact && <F label='업무용 이메일' v={p.email} />}
            <F
              label='국가연구자번호'
              v={p.researcherNo ?? (p.researcherNoPending ? '발급 전' : null)}
              num={!!p.researcherNo}
            />
          </div>
        </Sec>
      )}
      {editing === 'skills' ? (
        <TextForm {...props} title='역량' field='skills' max={2000} rows={5} />
      ) : (
        <Sec title='역량' onEdit={edit('skills')} locked={!!editing} empty={!p.skills} todo={!p.skills}>
          <p className={m.para}>{p.skills}</p>
        </Sec>
      )}
      {editing === 'edu' ? (
        <EduForm {...props} />
      ) : (
        <Sec
          title='학력'
          onEdit={edit('edu')}
          locked={!!editing}
          empty={p.educations.length === 0}
          todo={p.educations.length === 0}
        >
          <table className={m.rows}>
            <thead>
              <tr>
                <th style={{ width: 80 }}>구분</th>
                <th>학교</th>
                <th style={{ width: 180 }}>기간</th>
                <th>전공</th>
                <th>학과</th>
              </tr>
            </thead>
            <tbody>
              {p.educations.map((e, i) => (
                <tr key={i}>
                  <td>{e.degree && <span className={m.deg}>{e.degree}</span>}</td>
                  <td>{e.school}</td>
                  <td className={s.num}>{periodText(e.period)}</td>
                  <td>{e.major}</td>
                  <td>{e.department}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Sec>
      )}
      {editing === 'career' ? (
        <CareerForm {...props} />
      ) : (
        <Sec
          title='경력'
          onEdit={edit('career')}
          locked={!!editing}
          empty={p.careers.length === 0}
          none={p.careersNone}
          todo={p.missing.includes('경력')}
        >
          <table className={m.rows}>
            <thead>
              <tr>
                <th>회사</th>
                <th style={{ width: 200 }}>기간</th>
                <th>업무</th>
              </tr>
            </thead>
            <tbody>
              {p.careers.map((c, i) => (
                <tr key={i}>
                  <td>{c.company}</td>
                  <td className={s.num}>{periodText(c.period)}</td>
                  <td>{c.duty}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Sec>
      )}
      {editing === 'lang' ? (
        <TextForm {...props} title='어학' field='languages' max={500} rows={2} />
      ) : (
        <Sec
          title='어학'
          onEdit={edit('lang')}
          locked={!!editing}
          empty={!p.languages}
          none={p.languagesNone}
          todo={p.missing.includes('어학')}
        >
          <p className={m.para}>{p.languages}</p>
        </Sec>
      )}
    </>
  );
}

/** none = '해당 없음'에 체크함 · todo = 꼭 적어야 하는데 비어 있음 */
export function Sec(props: {
  title: string;
  /** 없으면 수정 버튼을 두지 않는다 */
  onEdit?: () => void;
  locked?: boolean;
  empty?: boolean;
  none?: boolean;
  todo?: boolean;
  children: ReactNode;
}) {
  const { title, onEdit, locked = false, empty = false, none = false, todo = false, children } = props;
  return (
    <section className={`${m.card} ${m.sec}`}>
      <div className={m.sh}>
        <h2>{title}</h2>
        {todo && <span className={m.todo}>적어야 함</span>}
        {onEdit && (
          <button type='button' className={s.btn} onClick={onEdit} disabled={locked}>
            {empty && !none ? '적기' : '수정'}
          </button>
        )}
      </div>
      {empty ? <p className={m.empty}>{none ? '해당 없음' : '아직 적지 않았습니다'}</p> : children}
    </section>
  );
}

export function F({ label, v, num = false }: { label: string; v: string | null | undefined; num?: boolean }) {
  return (
    <div className={m.f}>
      <span className={m.fl}>{label}</span>
      <div className={v ? (num ? s.num : '') : m.emptyV}>{v || '—'}</div>
    </div>
  );
}

/** 편집 칸 공통 — 저장·취소와 서버 오류 */
export function EditSec(props: {
  title: string;
  note?: string;
  /** 제목 줄 오른쪽 체크(해당 없음) */
  check?: ReactNode;
  onCancel: () => void;
  onSave: () => void;
  busy: boolean;
  err: string;
  children: ReactNode;
}) {
  const { title, note, check, onCancel, onSave, busy, err, children } = props;
  return (
    <section className={`${m.card} ${m.sec} ${m.editing}`}>
      <div className={m.sh}>
        <h2>{title}</h2>
        {note && <span className={s.note}>{note}</span>}
        {check}
      </div>
      {children}
      {err && <p className={s.fErr}>{err}</p>}
      <div className={m.foot}>
        <button type='button' className={s.btn} onClick={onCancel}>
          취소
        </button>
        <button type='button' className={`${s.btn} ${s.primary}`} onClick={onSave} disabled={busy}>
          저장
        </button>
      </div>
    </section>
  );
}

function useSave(onDone: () => void) {
  const { save: mutateAsync, busy: isPending } = useProfileSaver();
  const [err, setErr] = useState('');
  const save = async (body: MyProfileBody) => {
    setErr('');
    try {
      await mutateAsync(body);
      onDone();
    } catch (e) {
      setErr(worknoteErrorMessage(e));
    }
  };
  return { save, busy: isPending, err, setErr };
}

type FormProps = { p: StaffProfile; onDone: () => void };

function BasicForm({ p, onDone }: FormProps) {
  const { save, busy, err } = useSave(onDone);
  const { contact } = useProfileSaver();
  const [v, setV] = useState({
    nickname: p.nickname ?? '',
    birthDate: p.birthDate ?? '',
    phoneNumber: p.phoneNumber ?? '',
    email: p.email ?? '',
    researcherNo: p.researcherNo ?? '',
  });
  const [pending, setPending] = useState(!p.researcherNo && p.researcherNoPending);
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  const bad = {
    phoneNumber: contact && !PHONE.test(v.phoneNumber) ? "전화번호는 '-' 없이 숫자 9~11자리로 입력해 주세요" : '',
    email: contact && !EMAIL.test(v.email) ? '업무용 이메일 형식이 올바르지 않습니다' : '',
    researcherNo:
      !pending && !v.researcherNo
        ? "번호를 적거나 '발급 전'에 체크해 주세요"
        : v.researcherNo && !/^\d{1,20}$/.test(v.researcherNo)
          ? '국가연구자번호는 숫자만 입력해 주세요'
          : '',
  };
  const [tried, setTried] = useState(false);
  const submit = () => {
    setTried(true);
    if (Object.values(bad).some(Boolean)) return;
    const { phoneNumber, email, ...rest } = v;
    void save({
      ...rest,
      nickname: v.nickname.trim(),
      ...(contact ? { phoneNumber, email } : {}),
      researcherNo: pending ? '' : v.researcherNo,
      researcherNoPending: pending,
    });
  };
  const errOf = (k: keyof typeof bad) => (tried && bad[k] ? bad[k] : '');

  return (
    <EditSec title='기본 정보' onCancel={onDone} onSave={submit} busy={busy} err={err}>
      <div className={m.grid}>
        <Field label='닉네임' hint='프로젝트 제목·캘린더에 이름 대신 나옵니다. 비우면 이름'>
          <input
            className={s.input}
            value={v.nickname}
            maxLength={20}
            placeholder={p.name}
            onChange={set('nickname')}
          />
        </Field>
        <Field label='생년월일'>
          <input type='date' className={s.input} value={v.birthDate} max='9999-12-31' onChange={set('birthDate')} />
        </Field>
        {contact && (
          <>
            <Field label='전화번호' err={errOf('phoneNumber')}>
              <input
                type='tel'
                inputMode='numeric'
                className={`${s.input} ${errOf('phoneNumber') ? m.bad : ''}`}
                value={v.phoneNumber}
                placeholder="01012345678 ('-' 없이)"
                onChange={(e) => setV({ ...v, phoneNumber: phoneDigits(e.target.value) })}
              />
            </Field>
            <Field label='업무용 이메일' err={errOf('email')}>
              <input
                type='email'
                className={`${s.input} ${errOf('email') ? m.bad : ''}`}
                value={v.email}
                onChange={set('email')}
              />
            </Field>
          </>
        )}
        <Field label='국가연구자번호' err={errOf('researcherNo')}>
          <div className={m.withCheck}>
            <input
              inputMode='numeric'
              className={`${s.input} ${errOf('researcherNo') ? m.bad : ''}`}
              value={pending ? '' : v.researcherNo}
              placeholder={pending ? '회사에서 발급받으면 적어 주세요' : ''}
              disabled={pending}
              onChange={set('researcherNo')}
            />
            <NoneCheck label='발급 전' checked={pending} onChange={setPending} />
          </div>
        </Field>
      </div>
    </EditSec>
  );
}

function Field({ label, err, hint, children }: { label: string; err?: string; hint?: string; children: ReactNode }) {
  return (
    <label className={m.f}>
      <span className={m.fl}>{label}</span>
      {children}
      {hint && !err && <span className={m.hint}>{hint}</span>}
      {err && <span className={m.fe}>{err}</span>}
    </label>
  );
}

function TextForm(props: FormProps & { title: string; field: 'skills' | 'languages'; max: number; rows: number }) {
  const { p, onDone, title, field, max, rows } = props;
  const { save, busy, err } = useSave(onDone);
  const [v, setV] = useState(p[field] ?? '');
  // 어학만 '해당 없음'을 고를 수 있다
  const canNone = field === 'languages';
  const [none, setNone] = useState(canNone && p.languagesNone && !p.languages);
  return (
    <EditSec
      title={title}
      note={none ? undefined : `${v.length} / ${max}자`}
      check={canNone && <NoneCheck label='해당 없음' checked={none} onChange={setNone} />}
      onCancel={onDone}
      onSave={() => save(canNone ? { languages: none ? '' : v, languagesNone: none } : { [field]: v })}
      busy={busy}
      err={err}
    >
      {none ? (
        <p className={m.empty}>어학 성적·자격이 없으면 이대로 저장하세요</p>
      ) : (
        <textarea
          className={`${s.input} ${m.ta}`}
          rows={rows}
          maxLength={max}
          value={v}
          autoFocus
          onChange={(e) => setV(e.target.value)}
        />
      )}
    </EditSec>
  );
}

/** 학교·기간·전공·학과(회사·기간·업무)가 모두 비면 빈 줄 — 저장하지 않는다(서버도 버린다) */
const filledRow = (...v: (string | null)[]) => v.some((x) => x && x.trim());

const emptyEdu = (): StaffEducation => ({ degree: '학사', school: '', period: '', major: '', department: '' });
const emptyCareer = (): StaffCareer => ({ company: '', period: '', duty: '' });

function EduForm({ p, onDone }: FormProps) {
  const { save, busy, err } = useSave(onDone);
  const [periodErr, setPeriodErr] = useState('');
  const [rows, setRows] = useState<StaffEducation[]>(p.educations.length ? p.educations : [emptyEdu()]);
  const upd = (i: number, k: keyof StaffEducation, val: string) => {
    setPeriodErr('');
    setRows(rows.map((r, j) => (j === i ? { ...r, [k]: val } : r)));
  };
  return (
    <EditSec
      title='학력'
      onCancel={onDone}
      onSave={() =>
        rows.some((r) => periodIncomplete(r.period))
          ? setPeriodErr('기간의 연·월을 모두 골라 주세요')
          : save({ educations: rows.filter((r) => filledRow(r.school, r.period, r.major, r.department)) })
      }
      busy={busy}
      err={periodErr || err}
    >
      <div className={`${m.colh} ${m.eduCols}`}>
        <span>구분</span>
        <span>학교</span>
        <span>전공</span>
        <span>학과</span>
        <span />
      </div>
      {rows.map((r, i) => (
        <div key={i} className={`${m.erow} ${m.eduCols} ${m.eduRow}`}>
          <select
            className={`${s.input} ${m.degSel}`}
            value={r.degree ?? ''}
            onChange={(e) => upd(i, 'degree', e.target.value)}
          >
            {DEGREES.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
          <input
            className={s.input}
            placeholder='학교'
            maxLength={100}
            value={r.school ?? ''}
            onChange={(e) => upd(i, 'school', e.target.value)}
          />
          <input
            className={s.input}
            placeholder='예: 전자공학'
            maxLength={100}
            value={r.major ?? ''}
            onChange={(e) => upd(i, 'major', e.target.value)}
          />
          <input
            className={s.input}
            placeholder='예: 전자공학과'
            maxLength={100}
            value={r.department ?? ''}
            onChange={(e) => upd(i, 'department', e.target.value)}
          />
          <RemoveBtn onClick={() => setRows(rows.filter((_, j) => j !== i))} />
          <div className={`${m.periodLine} ${m.eduPeriod}`}>
            <span>기간</span>
            <PeriodInput value={r.period} onChange={(v) => upd(i, 'period', v)} />
          </div>
        </div>
      ))}
      {rows.length < 10 && <AddBtn label='학력 추가' onClick={() => setRows([...rows, emptyEdu()])} />}
    </EditSec>
  );
}

function CareerForm({ p, onDone }: FormProps) {
  const { save, busy, err } = useSave(onDone);
  const [periodErr, setPeriodErr] = useState('');
  const [rows, setRows] = useState<StaffCareer[]>(p.careers.length ? p.careers : [emptyCareer()]);
  const [none, setNone] = useState(p.careersNone && p.careers.length === 0);
  const upd = (i: number, k: keyof StaffCareer, val: string) => {
    setPeriodErr('');
    setRows(rows.map((r, j) => (j === i ? { ...r, [k]: val } : r)));
  };
  return (
    <EditSec
      title='경력'
      note={none ? undefined : '최근 경력을 위에 적어 주세요'}
      check={<NoneCheck label='해당 없음' checked={none} onChange={setNone} />}
      onCancel={onDone}
      onSave={() =>
        !none && rows.some((r) => periodIncomplete(r.period))
          ? setPeriodErr('기간의 연·월을 모두 골라 주세요')
          : save(
              none
                ? { careers: [], careersNone: true }
                : { careers: rows.filter((r) => filledRow(r.company, r.period, r.duty)), careersNone: false },
            )
      }
      busy={busy}
      err={periodErr || err}
    >
      {none ? (
        <p className={m.empty}>첫 직장이면 이대로 저장하세요</p>
      ) : (
        <>
          <div className={`${m.colh} ${m.careerCols}`}>
            <span>회사</span>
            <span>업무</span>
            <span />
          </div>
          {rows.map((r, i) => (
            <div key={i} className={`${m.erow} ${m.careerCols} ${m.eduRow}`}>
              <input
                className={s.input}
                placeholder='회사'
                maxLength={100}
                value={r.company ?? ''}
                onChange={(e) => upd(i, 'company', e.target.value)}
              />
              <input
                className={s.input}
                placeholder='맡은 업무'
                maxLength={200}
                value={r.duty ?? ''}
                onChange={(e) => upd(i, 'duty', e.target.value)}
              />
              <RemoveBtn onClick={() => setRows(rows.filter((_, j) => j !== i))} />
              <div className={`${m.periodLine} ${m.careerPeriod}`}>
                <span>기간</span>
                <PeriodInput value={r.period} onChange={(v) => upd(i, 'period', v)} />
              </div>
            </div>
          ))}
          {rows.length < 20 && <AddBtn label='경력 추가' onClick={() => setRows([...rows, emptyCareer()])} />}
        </>
      )}
    </EditSec>
  );
}

function NoneCheck({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className={m.none}>
      <input type='checkbox' checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

function RemoveBtn({ onClick }: { onClick: () => void }) {
  return (
    <button type='button' className={m.x} onClick={onClick} aria-label='이 줄 지우기'>
      <X className={s.iconSm} />
    </button>
  );
}

function AddBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type='button' className={m.add} onClick={onClick}>
      <Plus className={s.iconSm} />
      {label}
    </button>
  );
}
