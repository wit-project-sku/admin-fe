import { NavLink } from 'react-router-dom';
import { CircleAlert } from 'lucide-react';
import { type StaffProfile, type StaffProfileSummary } from '../../hooks/user-api/useStaffProfile';
import p from './ProfileState.module.css';

/** 남은 날 문구 — 0 이상이면 'N일 남음', 음수면 'N일 지남' */
const dueText = (left: number) => (left > 0 ? `${left}일 남음` : left === 0 ? '오늘까지' : `${-left}일 지남`);

/** 팀원 계정 표의 신상 정보 칸 — 다 적음 / 남은 날 / 지난 날 + 연구자번호 발급 전 */
export default function ProfileState({ info }: { info: StaffProfileSummary }) {
  return (
    <span className={p.cell}>
      {info.filled ? (
        <span className={p.ok}>다 적음</span>
      ) : info.profileDaysLeft < 0 ? (
        <span className={p.late} title={`안 적은 칸: ${info.missing.join(', ')}`}>
          미작성 D+{-info.profileDaysLeft}
        </span>
      ) : (
        <span className={p.wait} title={`안 적은 칸: ${info.missing.join(', ')}`}>
          작성 중 · {dueText(info.profileDaysLeft)}
        </span>
      )}
      {info.researcherNoPending && <span className={p.sub}>연구자번호 발급 전</span>}
    </span>
  );
}

/** 마이페이지 맨 위 — 아직 안 적은 칸과 기한 */
export function ProfileDueNote({ p: me }: { p: StaffProfile }) {
  const late = me.profileDaysLeft < 0;
  return (
    <div className={late ? `${p.note} ${p.noteLate}` : p.note}>
      <CircleAlert className={p.icon} />
      <span>
        <b>신상 정보를 다 적어 주세요</b> · 기한 {me.profileDueOn.slice(5).replace('-', '.')} (
        {dueText(me.profileDaysLeft)})
      </span>
      <span className={p.missing}>남은 칸: {me.missing.join(', ')}</span>
    </div>
  );
}

/** 업무노트 맨 위 띠 — 다 적을 때까지 모든 화면에 띄운다(7일 안은 노랑, 지나면 빨강). 높이는 BANNER_H 로 고정 */
export const BANNER_H = 36;
export function ProfileBanner({ me }: { me: StaffProfile }) {
  const late = me.profileDaysLeft < 0;
  return (
    <div className={late ? `${p.banner} ${p.bannerLate}` : p.banner}>
      <CircleAlert className={p.icon} />
      {late
        ? `신상 정보 기한이 ${-me.profileDaysLeft}일 지났습니다. 남은 칸: ${me.missing.join(', ')}`
        : `계정을 만들고 7일 안에 신상 정보를 적어 주세요 · ${dueText(me.profileDaysLeft)}`}
      <NavLink to='/worknote/me' className={p.go}>
        마이페이지에서 적기
      </NavLink>
    </div>
  );
}
