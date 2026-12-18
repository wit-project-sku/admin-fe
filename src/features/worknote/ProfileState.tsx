import { NavLink } from 'react-router-dom';
import { CircleAlert } from 'lucide-react';
import { type StaffProfile, type StaffProfileSummary } from '../../hooks/user-api/useStaffProfile';
import p from './ProfileState.module.css';

/** 남은 날 문구 — 0 이상이면 'N일 남음', 음수면 'N일 지남' */
const dueText = (left: number) => (left > 0 ? `${left}일 남음` : left === 0 ? '오늘까지' : `${-left}일 지남`);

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

/** 관리자·최고관리자용 띠 — 신상 정보를 다 적지 않은 팀원이 있으면 이름을 보여 준다(기한 지난 사람 먼저) */
export function TeamProfileBanner({ list }: { list: StaffProfileSummary[] }) {
  const late = list.filter((x) => x.profileDaysLeft < 0).sort((x, y) => x.profileDaysLeft - y.profileDaysLeft);
  const wait = list.filter((x) => x.profileDaysLeft >= 0).sort((x, y) => x.profileDaysLeft - y.profileDaysLeft);
  return (
    <div className={late.length ? `${p.banner} ${p.bannerLate}` : p.banner}>
      <CircleAlert className={p.icon} />
      <span className={p.bannerText}>
        신상 정보를 다 적지 않은 팀원 {list.length}명
        {late.length > 0 && ` · 기한 지남 ${late.map((x) => `${x.name}(D+${-x.profileDaysLeft})`).join(', ')}`}
        {wait.length > 0 && ` · 작성 중 ${wait.map((x) => `${x.name}(${dueText(x.profileDaysLeft)})`).join(', ')}`}
      </span>
    </div>
  );
}
