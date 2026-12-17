import { useState } from 'react';
import { X } from 'lucide-react';
import { useStaffProfile, useUpdateStaffHr, type StaffProfile } from '../../hooks/user-api/useStaffProfile';
import { worknoteErrorMessage } from '../../hooks/worknote-api/useWorknote';
import { normalizePhone } from '@/utils/normalizePhone';
import { Avatar } from './worknoteDisplay';
import { dotDate } from './staffProfileFormat';
import m from './MyPage.module.css';
import p from './StaffProfilePanel.module.css';
import s from './worknote.module.css';

/** 팀원 계정 › 팀원 정보 — 관리자는 사번·직위·입사일만 고치고, 본인이 쓴 칸은 읽기만 한다. */
export default function StaffProfilePanel({ userId, onClose }: { userId: number; onClose: () => void }) {
  const { data: d, error } = useStaffProfile(userId);
  const [editHr, setEditHr] = useState(false);

  return (
    <aside className={s.drawer}>
      {error && <p className={s.errorBox}>{worknoteErrorMessage(error)}</p>}
      {!d && !error && <p className={s.empty}>불러오는 중</p>}
      {d && (
        <>
          <div className={s.drawerTop}>
            <div className={s.who}>
              <Avatar name={d.name} />
              <div>
                <h2 className={p.name}>{d.name}</h2>
                <span className={s.note}>{d.username}</span>
              </div>
            </div>
            <button type='button' className={`${s.btn} ${s.ghost}`} onClick={onClose} title='닫기'>
              <X className={s.icon} />
            </button>
          </div>

          {editHr ? (
            <HrForm d={d} onDone={() => setEditHr(false)} />
          ) : (
            <Box
              title='관리자 입력'
              action={
                <button type='button' className={s.btn} onClick={() => setEditHr(true)}>
                  수정
                </button>
              }
            >
              <div className={p.grid}>
                <V label='사번' v={d.employeeNo} />
                <V label='직위' v={d.position} />
                <V label='입사일' v={dotDate(d.joinedOn)} />
              </div>
            </Box>
          )}

          <Box title='본인 입력' action={<span className={s.note}>읽기 전용</span>}>
            <div className={p.grid}>
              <V label='생년월일' v={dotDate(d.birthDate)} />
              <V label='전화번호' v={d.phoneNumber ? normalizePhone(d.phoneNumber) : null} />
              <V label='회사 이메일' v={d.email} />
              <V label='개인 이메일' v={d.personalEmail} />
              <V label='국가연구자번호' v={d.researcherNo} />
              <V label='최종학위' v={d.highestDegree} />
            </div>
          </Box>
          <Box title='학력'>
            {d.educations.length === 0 && <p className={m.empty}>아직 적지 않았습니다</p>}
            {d.educations.map((e, i) => (
              <div key={i} className={p.line}>
                {e.degree && <span className={m.deg}>{e.degree}</span>}{' '}
                {[e.school, e.period, e.major].filter(Boolean).join(' · ')}
              </div>
            ))}
          </Box>
          <Box title='경력'>
            {d.careers.length === 0 && <p className={m.empty}>아직 적지 않았습니다</p>}
            {d.careers.map((c, i) => (
              <div key={i} className={p.line}>
                {[c.company, c.period, c.duty].filter(Boolean).join(' · ')}
              </div>
            ))}
          </Box>
          <Box title='역량'>
            {d.skills ? <p className={m.para}>{d.skills}</p> : <p className={m.empty}>아직 적지 않았습니다</p>}
          </Box>
          <Box title='어학'>
            {d.languages ? <p className={m.para}>{d.languages}</p> : <p className={m.empty}>아직 적지 않았습니다</p>}
          </Box>
        </>
      )}
    </aside>
  );
}

function Box({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className={p.box}>
      <h3 className={p.bh}>
        <span>{title}</span>
        {action}
      </h3>
      {children}
    </section>
  );
}

function V({ label, v }: { label: string; v: string | null | undefined }) {
  return (
    <div className={m.f}>
      <span className={m.fl}>{label}</span>
      <div className={v ? s.num : m.emptyV}>{v || '—'}</div>
    </div>
  );
}

function HrForm({ d, onDone }: { d: StaffProfile; onDone: () => void }) {
  const { mutateAsync, isPending } = useUpdateStaffHr();
  const [v, setV] = useState({
    employeeNo: d.employeeNo ?? '',
    position: d.position ?? '',
    joinedOn: d.joinedOn ?? '',
  });
  const [err, setErr] = useState('');
  const save = async () => {
    setErr('');
    try {
      await mutateAsync({ userId: d.userId, body: { ...v, joinedOn: v.joinedOn || null } });
      onDone();
    } catch (e) {
      setErr(worknoteErrorMessage(e));
    }
  };
  return (
    <section className={`${p.box} ${m.editing}`}>
      <h3 className={p.bh}>
        <span>관리자 입력</span>
      </h3>
      <div className={p.grid}>
        <label className={m.f}>
          <span className={m.fl}>사번</span>
          <input
            className={s.input}
            maxLength={20}
            value={v.employeeNo}
            autoFocus
            onChange={(e) => setV({ ...v, employeeNo: e.target.value })}
          />
        </label>
        <label className={m.f}>
          <span className={m.fl}>직위</span>
          <input
            className={s.input}
            maxLength={30}
            placeholder='예: 대리'
            value={v.position}
            onChange={(e) => setV({ ...v, position: e.target.value })}
          />
        </label>
        <label className={m.f}>
          <span className={m.fl}>입사일</span>
          <input
            type='date'
            className={s.input}
            max='9999-12-31'
            value={v.joinedOn}
            onChange={(e) => setV({ ...v, joinedOn: e.target.value })}
          />
        </label>
      </div>
      {err && <p className={s.fErr}>{err}</p>}
      <div className={m.foot}>
        <button type='button' className={s.btn} onClick={onDone}>
          취소
        </button>
        <button type='button' className={`${s.btn} ${s.primary}`} onClick={save} disabled={isPending}>
          저장
        </button>
      </div>
    </section>
  );
}
