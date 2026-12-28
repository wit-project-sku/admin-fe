import { NavLink, useNavigate } from 'react-router-dom';
import { useMemo, type ReactNode } from 'react';
import styles from './AdminNav.module.css';
import { useGetMe, ROLE_USER } from '../../hooks/auth-api/useGetMe';

type NavItemDef = {
  label: string;
  path: string;
  icon: ReactNode;
  /** Opens in a new tab (e.g. external storage); when set, `path` is only used as a React key. */
  externalHref?: string;
  /** 하위 경로에서는 활성 표시하지 않는다(예: `/admin/onsite-events` 가 `/stats` 에서 같이 켜지지 않게). */
  end?: boolean;
};

type NavGroupDef = {
  label: string;
  items: NavItemDef[];
};

const AR_OUTFIT_PHOTOS_DRIVE_URL =
  'https://drive.google.com/drive/folders/1Bfj3CrYzCIXaujhm4UcleprSKKWftWSo';

const GOOGLE_DRIVE_HOME_URL = 'https://drive.google.com/drive/home';

const GOOGLE_SHEETS_ACCOUNT_URL =
  'https://docs.google.com/spreadsheets/d/1UX8ETM2u2892yMIS8PxVp7Tnv4vNRM7re5bsrukbd7g/edit?gid=961778831#gid=961778831';

/** 인사랑(카페24) 쇼핑몰. 우리 앱에 화면이 없고 새 탭으로 넘겨주기만 한다. */
const INSARANG_SHOP_URL = 'https://witinsarang.cafe24.com/';

const WITS_APP_OVERVIEW_GROUP: NavGroupDef = {
  label: 'WITS 앱 오버뷰',
  items: [
    {
      label: '가입자 수',
      path: '/admin/app-users',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <rect x='5' y='2' width='14' height='20' rx='2' />
          <line x1='12' y1='18' x2='12.01' y2='18' />
        </svg>
      ),
    },
  ],
};

const AR_OUTFIT_GROUP: NavGroupDef = {
  label: 'AR 착장 오버뷰',
  items: [
    {
      label: '착장 통계 분석',
      path: '/admin/dashboard',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <rect x='3' y='3' width='7' height='7' />
          <rect x='14' y='3' width='7' height='7' />
          <rect x='14' y='14' width='7' height='7' />
          <rect x='3' y='14' width='7' height='7' />
        </svg>
      ),
    },
    {
      label: '의상 등록 관리',
      path: '/admin/outfits',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <path d='M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.57a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.57a2 2 0 0 0-1.34-2.23z' />
        </svg>
      ),
    },
    {
      label: '키오스크별 카테고리',
      path: '/admin/outfit-categories',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <rect x='3' y='4' width='18' height='4' rx='1' />
          <rect x='3' y='12' width='11' height='4' rx='1' />
          <line x1='17' y1='14' x2='21' y2='14' />
          <line x1='3' y1='20' x2='14' y2='20' />
        </svg>
      ),
    },
    {
      label: '상세 분석 리포트',
      path: '/admin/reports',
      end: true,
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <line x1='18' y1='20' x2='18' y2='10' />
          <line x1='12' y1='20' x2='12' y2='4' />
          <line x1='6' y1='20' x2='6' y2='14' />
        </svg>
      ),
    },
    {
      label: '통계 리포트',
      path: '/admin/stat-reports',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <path d='M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z' />
          <polyline points='14 2 14 8 20 8' />
          <line x1='8' y1='13' x2='16' y2='13' />
          <line x1='8' y1='17' x2='13' y2='17' />
        </svg>
      ),
    },
    {
      label: '유동인구 리포트',
      path: '/admin/footfall-reports',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <path d='M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2' />
          <circle cx='9' cy='7' r='4' />
          <path d='M23 21v-2a4 4 0 0 0-3-3.87' />
          <path d='M16 3.13a4 4 0 0 1 0 7.75' />
        </svg>
      ),
    },
    // 최고 관리자 전용 — AR_OUTFIT_GROUP 은 NAV_GROUPS(ROLE_ADMIN)에만 들어가 ROLE_USER 에게는 안 보인다.
    {
      label: '체형 측정 데이터',
      path: '/admin/reports/body-measurements',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <circle cx='12' cy='4.5' r='2.5' />
          <path d='M12 7v7' />
          <path d='M7 10h10' />
          <path d='M12 14l-3 7' />
          <path d='M12 14l3 7' />
        </svg>
      ),
    },
    {
      label: 'AR착장 사진데이터',
      path: '__nav_external_ar_outfit_photos__',
      externalHref: AR_OUTFIT_PHOTOS_DRIVE_URL,
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <path d='M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z' />
        </svg>
      ),
    },
    {
      label: '구글 드라이브',
      path: '__nav_external_google_drive_home__',
      externalHref: GOOGLE_DRIVE_HOME_URL,
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <path d='M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z' />
        </svg>
      ),
    },
    {
      label: '구글 엑셀(계정)',
      path: '__nav_external_google_sheets_account__',
      externalHref: GOOGLE_SHEETS_ACCOUNT_URL,
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <rect x='3' y='3' width='18' height='18' rx='2' />
          <line x1='3' y1='9' x2='21' y2='9' />
          <line x1='3' y1='15' x2='21' y2='15' />
          <line x1='9' y1='3' x2='9' y2='21' />
          <line x1='15' y1='3' x2='15' y2='21' />
        </svg>
      ),
    },
  ],
};

const WITH_USAGE_GROUP: NavGroupDef = {
  label: 'WITH 사용 오버뷰',
  items: [
    {
      label: '아이콘 사용 분석',
      path: '/admin/kiosk-analytics',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <path d='M3 3v18h18' />
          <path d='M7 16l4-4 4 4 6-8' />
        </svg>
      ),
    },
    // 숨김(2026-10-08): '아이콘 등록 관리' 메뉴. 키오스크 앱이 서버 위치를 쓰지 않고 고정 화면을 그리게 되어
    // (인사동 리뉴얼) 관리자 웹의 실사 미러가 실제 화면과 달라졌다. 페이지/라우트(/admin/kiosk-buttons)는 유지 —
    // 재활성화하려면 아래 항목 주석 해제. (2026-08-31 재활성화 → 2026-10-08 다시 숨김)
    // {
    //   label: '아이콘 등록 관리',
    //   path: '/admin/kiosk-buttons',
    //   icon: (
    //     <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
    //       <rect x='3' y='3' width='7' height='7' rx='1' />
    //       <rect x='14' y='3' width='7' height='7' rx='1' />
    //       <rect x='14' y='14' width='7' height='7' rx='1' />
    //       <rect x='3' y='14' width='7' height='7' rx='1' />
    //     </svg>
    //   ),
    // },
    // 보류(2026-07-10): '언어 텍스트 관리'(엑셀형 자막 그리드) 메뉴 숨김. 페이지/라우트/백엔드는 유지 —
    // 재활성화하려면 아래 항목 주석 해제.
    // {
    //   label: '언어 텍스트 관리',
    //   path: '/admin/kiosk-subtitles',
    //   icon: (
    //     <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
    //       <rect x='3' y='3' width='18' height='18' rx='1' />
    //       <path d='M3 9h18M3 15h18M9 3v18M15 3v18' />
    //     </svg>
    //   ),
    // },
  ],
};

const ONSITE_EVENT_GROUP: NavGroupDef = {
  label: '행사 오버뷰',
  items: [
    {
      label: '행사 촬영 통계',
      path: '/admin/onsite-events/stats',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <path d='M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z' />
          <circle cx='12' cy='13' r='4' />
        </svg>
      ),
    },
    {
      label: '행사 등록 관리',
      path: '/admin/onsite-events',
      end: true,
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <rect x='3' y='4' width='18' height='18' rx='2' />
          <line x1='16' y1='2' x2='16' y2='6' />
          <line x1='8' y1='2' x2='8' y2='6' />
          <line x1='3' y1='10' x2='21' y2='10' />
        </svg>
      ),
    },
  ],
};

const WITS_APP_GROUP: NavGroupDef = {
  label: 'WITS 앱 관리',
  items: [
    {
      label: '이벤트 관리',
      path: '/admin/wits-events',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <polyline points='20 12 20 22 4 22 4 12' />
          <rect x='2' y='7' width='20' height='5' />
          <line x1='12' y1='22' x2='12' y2='7' />
          <path d='M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z' />
          <path d='M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z' />
        </svg>
      ),
    },
    {
      label: '알림 관리',
      path: '/admin/wits-notifications',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <path d='M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9' />
          <path d='M13.73 21a2 2 0 0 1-3.46 0' />
        </svg>
      ),
    },
    {
      label: '광고 관리',
      path: '/admin/ads',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <path d='M3 11l18-5v12L3 14v-3z' />
          <path d='M11.6 16.8a3 3 0 1 1-5.8-1.6' />
        </svg>
      ),
    },
  ],
};

const LOTTE_GROUP: NavGroupDef = {
  label: '롯데 키오스크',
  items: [
    {
      label: '사연 관리',
      path: '/admin/lotte/stories',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <path d='M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z' />
          <line x1='8' y1='9' x2='16' y2='9' />
          <line x1='8' y1='13' x2='13' y2='13' />
        </svg>
      ),
    },
    {
      label: '영화 나눔 현황',
      path: '/admin/lotte/movie-share',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <rect x='2' y='4' width='20' height='16' rx='2' />
          <line x1='7' y1='4' x2='7' y2='20' />
          <line x1='17' y1='4' x2='17' y2='20' />
          <line x1='2' y1='9' x2='7' y2='9' />
          <line x1='2' y1='15' x2='7' y2='15' />
          <line x1='17' y1='9' x2='22' y2='9' />
          <line x1='17' y1='15' x2='22' y2='15' />
        </svg>
      ),
    },
    {
      label: '건물 이벤트',
      path: '/admin/lotte/events',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <rect x='3' y='4' width='18' height='18' rx='2' />
          <line x1='16' y1='2' x2='16' y2='6' />
          <line x1='8' y1='2' x2='8' y2='6' />
          <line x1='3' y1='10' x2='21' y2='10' />
          <path d='M8 14h3v3H8z' />
        </svg>
      ),
    },
  ],
};

const KIOSK_CONTENT_GROUP: NavGroupDef = {
  label: '키오스크 컨텐츠 관리',
  items: [
    {
      label: '상점 등록 관리',
      path: '/admin/shops',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <path d='M3 9l1.5-5h15L21 9' />
          <path d='M4 9v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9' />
          <path d='M3 9h18' />
          <path d='M9 20v-6h6v6' />
        </svg>
      ),
    },
    {
      label: '배너 관리',
      path: '/admin/banners',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <rect x='3' y='4' width='18' height='7' rx='1' />
          <rect x='3' y='15' width='18' height='5' rx='1' />
          <path d='M7 7.5h4' />
        </svg>
      ),
    },
    {
      label: '배경 사진 관리',
      path: '/admin/backgrounds',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <rect x='3' y='3' width='18' height='18' rx='2' />
          <circle cx='8.5' cy='8.5' r='1.5' />
          <path d='M21 15l-5-5L5 21' />
        </svg>
      ),
    },
    {
      label: '틀린그림찾기 관리',
      path: '/admin/spot-difference',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <rect x='3' y='4' width='7' height='16' rx='1' />
          <rect x='14' y='4' width='7' height='16' rx='1' />
          <circle cx='17.5' cy='12' r='1.5' />
        </svg>
      ),
    },
  ],
};

const DONATION_GROUP: NavGroupDef = {
  label: '기부 관리',
  items: [
    {
      label: '기부 대시보드',
      path: '/admin/donations/dashboard',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <rect x='3' y='3' width='7' height='7' />
          <rect x='14' y='3' width='7' height='7' />
          <rect x='14' y='14' width='7' height='7' />
          <rect x='3' y='14' width='7' height='7' />
        </svg>
      ),
    },
    {
      label: 'NGO 기부',
      path: '/admin/donations/ngo',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <path d='M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z' />
        </svg>
      ),
    },
    {
      label: '학교 기부',
      path: '/admin/donations/school',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <path d='M22 10v6M2 10l10-5 10 5-10 5z' />
          <path d='M6 12v5c3 3 9 3 12 0v-5' />
        </svg>
      ),
    },
  ],
};

const WITH_MARKET_DASHBOARD_ITEM: NavItemDef = {
  label: '위드마켓 대시보드',
  path: '/admin/dashboard',
  icon: (
    <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
      <rect x='3' y='3' width='7' height='7' />
      <rect x='14' y='3' width='7' height='7' />
      <rect x='14' y='14' width='7' height='7' />
      <rect x='3' y='14' width='7' height='7' />
    </svg>
  ),
};

const WITH_MARKET_GROUP: NavGroupDef = {
  label: '위드마켓 오버뷰',
  items: [
    {
      label: '상품 결제 관리',
      path: '/admin/payments',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <rect x='1' y='4' width='22' height='16' rx='2' />
          <line x1='1' y1='10' x2='23' y2='10' />
        </svg>
      ),
    },
    {
      label: '상품 배송 관리',
      path: '/admin/deliveries',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <rect x='1' y='3' width='15' height='13' />
          <polygon points='16 8 20 8 23 11 23 16 16 16 16 8' />
          <circle cx='5.5' cy='18.5' r='2.5' />
          <circle cx='18.5' cy='18.5' r='2.5' />
        </svg>
      ),
    },
    {
      label: '상품 환불 관리',
      path: '/admin/refunds',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <polyline points='1 4 1 10 7 10' />
          <path d='M3.51 15a9 9 0 1 0 .49-4.95' />
        </svg>
      ),
    },
    {
      label: '상품 등록 관리',
      path: '/admin/products',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <path d='M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z' />
          <line x1='3' y1='6' x2='21' y2='6' />
          <path d='M16 10a4 4 0 0 1-8 0' />
        </svg>
      ),
    },
    {
      label: '인사랑 페이지로 이동',
      path: '__nav_external_insarang_shop__',
      externalHref: INSARANG_SHOP_URL,
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <path d='M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6' />
          <polyline points='15 3 21 3 21 9' />
          <line x1='10' y1='14' x2='21' y2='3' />
        </svg>
      ),
    },
  ],
};

const SYSTEM_GROUP: NavGroupDef = {
  label: '시스템 관리',
  items: [
    {
      label: '키오스크 실행 모니터링',
      path: '/admin/kiosk-health',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <polyline points='22 12 18 12 15 21 9 3 6 12 2 12' />
        </svg>
      ),
    },
    {
      label: '설치 등록 관리',
      path: '/admin/installations',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <path d='M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z' />
          <polyline points='14 2 14 8 20 8' />
          <path d='M9 15l2 2 4-4' />
        </svg>
      ),
    },
    {
      label: '사용자 관리',
      path: '/admin/users',
      icon: (
        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <path d='M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2' />
          <circle cx='9' cy='7' r='4' />
          <path d='M23 21v-2a4 4 0 0 0-3-3.87' />
          <path d='M16 3.13a4 4 0 0 1 0 7.75' />
        </svg>
      ),
    },
  ],
};

const NAV_GROUPS: NavGroupDef[] = [
  // WITS 앱 오버뷰 — 직원 이상 전용(USER_NAV_GROUPS 에 없고 USER_ALLOWED_PATHS 에도 없다)
  WITS_APP_OVERVIEW_GROUP,
  AR_OUTFIT_GROUP,
  WITH_USAGE_GROUP,
  ONSITE_EVENT_GROUP,
  // WITS 앱 관리 — ROLE_ADMIN 전용(USER_NAV_GROUPS 에 없고 USER_ALLOWED_PATHS 에도 없다)
  WITS_APP_GROUP,
  KIOSK_CONTENT_GROUP,
  // 롯데 키오스크 — ROLE_ADMIN 전용(USER_NAV_GROUPS 에 없고 USER_ALLOWED_PATHS 에도 없다)
  LOTTE_GROUP,
  DONATION_GROUP,
  WITH_MARKET_GROUP,
  SYSTEM_GROUP,
];

const USER_NAV_GROUPS: NavGroupDef[] = [
  {
    label: '위드마켓 오버뷰',
    items: [WITH_MARKET_DASHBOARD_ITEM, ...WITH_MARKET_GROUP.items],
  },
];

function NavItem({ item, collapsed }: { item: NavItemDef; collapsed: boolean }) {
  if (item.externalHref) {
    return (
      <a
        href={item.externalHref}
        target='_blank'
        rel='noopener noreferrer'
        className={styles.item}
        title={collapsed ? item.label : undefined}
      >
        <span className={styles.icon}>{item.icon}</span>
        <span className={styles.label}>{item.label}</span>
      </a>
    );
  }

  return (
    <NavLink
      to={item.path}
      end={item.end}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) => `${styles.item} ${isActive ? styles.active : ''}`}
    >
      <span className={styles.icon}>{item.icon}</span>
      <span className={styles.label}>{item.label}</span>
    </NavLink>
  );
}

type AdminNavProps = {
  collapsed?: boolean;
};

export default function AdminNav({ collapsed = false }: AdminNavProps) {
  const navigate = useNavigate();
  const { data: me } = useGetMe();

  const visibleGroups = useMemo<NavGroupDef[]>(
    () => (me?.role === ROLE_USER ? USER_NAV_GROUPS : NAV_GROUPS),
    [me?.role],
  );

  return (
    <aside className={`${styles.sidebar} ${collapsed ? styles.sidebarCollapsed : ''}`}>
      <nav className={styles.nav} aria-label='관리자 메뉴'>
        <div className={styles.navHeader}>
          <button
          type='button'
          className={styles.logo}
          onClick={() => navigate('/admin/dashboard')}
          aria-label='대시보드로 이동'
        >
          <div className={styles.logoMark}>W</div>
          <div className={styles.logoText}>
            <span className={styles.logoName}>Wit Global</span>
            <span className={styles.logoSub}>ADMIN HUB</span>
          </div>
        </button>
        </div>

        <div className={styles.navScroll}>
        {visibleGroups.map((group) => (
          <div key={group.label} className={styles.group}>
            <span className={styles.groupLabel}>{group.label}</span>
            {group.items.map((item) => (
              <NavItem key={item.path} item={item} collapsed={collapsed} />
            ))}
          </div>
        ))}
        </div>

      </nav>
    </aside>
  );
}
