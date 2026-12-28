import { HashRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import AdminLayout from '@layouts/AdminLayout';
import WorknoteLayout from '@layouts/WorknoteLayout';
import { useAuthStore } from '../stores/authStore';
import { bootstrapAuthSession } from '../utils/axios';
import { ROLE_USER, canManageAllUsers, isStaffRole, useGetMe } from '../hooks/auth-api/useGetMe';
import { isPathAllowedForRole, ROLE_DEFAULT_LANDING } from '../utils/roleAccess';

const LoginPage = lazy(() => import('@pages/LoginPage'));
const DashboardPage = lazy(() => import('@pages/DashboardPage'));
const WithMarketDashboardPage = lazy(() => import('@pages/WithMarketDashboardPage'));
const ProductManagePage = lazy(() => import('@pages/ProductManagePage'));
const ShopsManagePage = lazy(() => import('@pages/ShopsManagePage'));
const BannerManagePage = lazy(() => import('@pages/BannerManagePage'));
const BackgroundManagePage = lazy(() => import('@pages/BackgroundManagePage'));
const PuzzleManagePage = lazy(() => import('@pages/PuzzleManagePage'));
const DonationManagePage = lazy(() => import('@pages/DonationManagePage'));
const DonationDashboardPage = lazy(() => import('@pages/DonationDashboardPage'));
const PaymentManagePage = lazy(() => import('@pages/PaymentManagePage'));
const DeliveryManagePage = lazy(() => import('@pages/DeliveryManagePage'));
const RefundManagePage = lazy(() => import('@pages/RefundManagePage'));
const ReportsPage = lazy(() => import('@pages/ReportsPage'));
const StatReportsPage = lazy(() => import('@pages/StatReportsPage'));
const FootfallReportsPage = lazy(() => import('@pages/FootfallReportsPage'));
const BodyMeasurementPage = lazy(() => import('@pages/BodyMeasurementPage'));
const OutfitsPage = lazy(() => import('@pages/OutfitsPage'));
const KioskOutfitCategoryPage = lazy(() => import('@pages/KioskOutfitCategoryPage'));
const KioskAnalyticsPage = lazy(() => import('@pages/KioskAnalyticsPage'));
const KioskButtonManagePage = lazy(() => import('@pages/KioskButtonManagePage'));
const KioskSubtitleGridPage = lazy(() => import('@pages/KioskSubtitleGridPage'));
const KioskHealthPage = lazy(() => import('@pages/KioskHealthPage'));
const UserManagePage = lazy(() => import('@pages/UserManagePage'));
const OnsiteEventsPage = lazy(() => import('@pages/OnsiteEventsPage'));
const OnsiteEventStatsPage = lazy(() => import('@pages/OnsiteEventStatsPage'));
const WitsEventManagePage = lazy(() => import('@pages/WitsEventManagePage'));
const WitsNotificationManagePage = lazy(() => import('@pages/WitsNotificationManagePage'));
const AppUserStatsPage = lazy(() => import('@pages/AppUserStatsPage'));
const AdManagePage = lazy(() => import('@pages/AdManagePage'));
const InstallationsPage = lazy(() => import('@pages/InstallationsPage'));
const StoryManagePage = lazy(() => import('@pages/StoryManagePage'));
const MovieSharePage = lazy(() => import('@pages/MovieSharePage'));
const LotteEventManagePage = lazy(() => import('@pages/LotteEventManagePage'));
const SelectPage = lazy(() => import('@pages/SelectPage'));
const ProjectsTab = lazy(() => import('../features/worknote/ProjectsTab'));
const RecordTab = lazy(() => import('../features/worknote/RecordTab'));
const MembersTab = lazy(() => import('../features/worknote/MembersTab'));
const AccountsTab = lazy(() => import('../features/worknote/AccountsTab'));
const MyPage = lazy(() => import('../features/worknote/MyPage'));
const NotFoundPage = lazy(() => import('@pages/notfound/NotFound'));

const Loader = () => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '80vh',
      fontSize: 12,
      color: '#94a3b8',
      fontWeight: 700,
    }}
  >
    불러오는 중...
  </div>
);

function AuthBootstrap({ children }: { children: ReactNode }) {
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const authBootstrapped = useAuthStore((state) => state.authBootstrapped);

  useEffect(() => {
    if (!hasHydrated || authBootstrapped) return;
    void bootstrapAuthSession().finally(() => {
      useAuthStore.getState().setAuthBootstrapped(true);
    });
  }, [hasHydrated, authBootstrapped]);

  if (!hasHydrated || !authBootstrapped) return <Loader />;
  return children;
}

function Guard({ children }: { children: ReactNode }) {
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  if (!hasHydrated) return <Loader />;
  return isAuthenticated ? children : <Navigate to="/admin/login" replace />;
}
function LoginGuard({ children }: { children: ReactNode }) {
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  if (!hasHydrated) return <Loader />;
  return isAuthenticated ? <Navigate to="/select" replace /> : children;
}

/** Authorizes the current pathname against the user's role. Blocks any path the role cannot access. */
function RoleGuard({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { data: me, isLoading, isError } = useGetMe();

  if (isLoading && !me) return <Loader />;
  if (isError || !me) return <>{children}</>;

  if (!isPathAllowedForRole(me.role, pathname)) {
    return <Navigate to={ROLE_DEFAULT_LANDING[me.role]} replace />;
  }
  return <>{children}</>;
}

/** 업무노트 — 직원 계정(관리자·직원·개발자)만. 입점사는 대시보드로 보낸다. */
function StaffGuard({ children }: { children: ReactNode }) {
  const { data: me, isLoading } = useGetMe();
  if (isLoading && !me) return <Loader />;
  if (!isStaffRole(me?.role)) return <Navigate to="/admin/dashboard" replace />;
  return <>{children}</>;
}

/** 팀원 계정 탭 — 관리자·개발자만. */
function AccountsGuard({ children }: { children: ReactNode }) {
  const { data: me } = useGetMe();
  if (!canManageAllUsers(me?.role)) return <Navigate to="/worknote/projects" replace />;
  return <>{children}</>;
}

/** Dashboard dispatcher: ROLE_USER sees a dedicated 위드마켓 dashboard; staff roles (ADMIN·EMPLOYEE·DEVELOPER) see the full dashboard. */
function RoleAwareDashboard() {
  const { data: me } = useGetMe();
  if (me?.role === ROLE_USER) return <WithMarketDashboardPage />;
  return <DashboardPage />;
}

export default function AppRouter() {
  return (
    <Router>
      <AuthBootstrap>
        <Suspense fallback={<Loader />}>
          <Routes>
          <Route path="/" element={<Navigate to="/select" replace />} />
          <Route
            path="/select"
            element={
              <Guard>
                <SelectPage />
              </Guard>
            }
          />
          <Route
            path="/worknote"
            element={
              <Guard>
                <StaffGuard>
                  <WorknoteLayout />
                </StaffGuard>
              </Guard>
            }
          >
            <Route index element={<Navigate to="projects" replace />} />
            <Route path="projects" element={<ProjectsTab />} />
            <Route path="record" element={<RecordTab />} />
            <Route path="members" element={<MembersTab />} />
            <Route path="me" element={<MyPage />} />
            <Route
              path="accounts"
              element={
                <AccountsGuard>
                  <AccountsTab />
                </AccountsGuard>
              }
            />
            <Route path="*" element={<Navigate to="/worknote/projects" replace />} />
          </Route>
          <Route
            path="/admin/login"
            element={
              <LoginGuard>
                <LoginPage />
              </LoginGuard>
            }
          />
          <Route
            path="/admin/*"
            element={
              <Guard>
                <RoleGuard>
                  <AdminLayout />
                </RoleGuard>
              </Guard>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<RoleAwareDashboard />} />
            <Route path="app-users" element={<AppUserStatsPage />} />
            <Route path="products" element={<ProductManagePage />} />
            <Route path="shops" element={<ShopsManagePage />} />
            <Route path="banners" element={<BannerManagePage />} />
            <Route path="backgrounds" element={<BackgroundManagePage />} />
            <Route path="spot-difference" element={<PuzzleManagePage />} />
            <Route path="kiosk-banners" element={<Navigate to="/admin/banners" replace />} />
            <Route path="donations" element={<Navigate to="/admin/donations/dashboard" replace />} />
            <Route path="donations/dashboard" element={<DonationDashboardPage />} />
            <Route path="donations/ngo" element={<DonationManagePage lockedMode="NGO" />} />
            <Route path="donations/school" element={<DonationManagePage lockedMode="SCHOOL" />} />
            <Route path="payments" element={<PaymentManagePage />} />
            <Route path="deliveries" element={<DeliveryManagePage />} />
            <Route path="refunds" element={<RefundManagePage />} />
            <Route path="reports" element={<ReportsPage />} />
            {/* 체형 측정 데이터 — ROLE_ADMIN 전용(USER_ALLOWED_PATHS 에 없어 RoleGuard 가 막는다) */}
            <Route path="reports/body-measurements" element={<BodyMeasurementPage />} />
            <Route path="stat-reports" element={<StatReportsPage />} />
            <Route path="footfall-reports" element={<FootfallReportsPage />} />
            <Route path="outfits" element={<OutfitsPage />} />
            <Route path="outfit-categories" element={<KioskOutfitCategoryPage />} />
            <Route path="kiosk-analytics" element={<KioskAnalyticsPage />} />
            <Route path="kiosk-buttons" element={<KioskButtonManagePage />} />
            <Route path="kiosk-subtitles" element={<KioskSubtitleGridPage />} />
            <Route path="kiosk-health" element={<KioskHealthPage />} />
            <Route path="kiosk-apps" element={<Navigate to="/admin/kiosk-buttons" replace />} />
            {/* 행사 오버뷰 — ROLE_ADMIN 전용(USER_ALLOWED_PATHS 에 없어 RoleGuard 가 막는다) */}
            <Route path="onsite-events" element={<OnsiteEventsPage />} />
            <Route path="onsite-events/stats" element={<OnsiteEventStatsPage />} />
            {/* WITS 앱 관리 — ROLE_ADMIN 전용(USER_ALLOWED_PATHS 에 없어 RoleGuard 가 막는다) */}
            <Route path="wits-events" element={<WitsEventManagePage />} />
            <Route path="wits-notifications" element={<WitsNotificationManagePage />} />
            <Route path="ads" element={<AdManagePage />} />
            {/* 설치 등록 관리 — ROLE_ADMIN 전용(USER_ALLOWED_PATHS 에 없어 RoleGuard 가 막는다) */}
            <Route path="installations" element={<InstallationsPage />} />
            {/* 롯데 키오스크 — ROLE_ADMIN 전용(USER_ALLOWED_PATHS 에 없어 RoleGuard 가 막는다) */}
            <Route path="lotte/stories" element={<StoryManagePage />} />
            <Route path="lotte/movie-share" element={<MovieSharePage />} />
            <Route path="lotte/events" element={<LotteEventManagePage />} />
            <Route path="users" element={<UserManagePage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/admin/login" replace />} />
        </Routes>
      </Suspense>
      </AuthBootstrap>
    </Router>
  );
}
