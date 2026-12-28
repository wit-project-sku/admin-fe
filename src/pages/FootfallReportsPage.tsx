// 유동인구 리포트 — 좌측 네비 '통계 리포트' 바로 아래 메뉴. 키오스크별 주간/월간 유동인구.
// 양식·기간·지점 선택·PDF 는 통계 리포트와 같은 화면을 쓴다.
import StatReportsPage from './StatReportsPage';

export default function FootfallReportsPage() {
  return <StatReportsPage scope='footfall' />;
}
