import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { usernameFromAccessToken } from '../utils/authToken';

export type AuthState = {
  accessToken: string | null;
  refreshToken: string | null;
  username: string | null;
  isAuthenticated: boolean;
  hasHydrated: boolean;
  authBootstrapped: boolean;
  setTokens: (accessToken: string, refreshToken?: string | null, username?: string | null) => void;
  clearAuth: () => void;
  refreshAccessToken: (accessToken: string, refreshToken?: string | null, username?: string | null) => void;
  setAuthBootstrapped: (value: boolean) => void;
  getAuthSnapshot: () => AuthState;
};

const AUTH_STORAGE_KEY = 'admin-auth';

function computeIsAuthenticated(accessToken: string | null, refreshToken: string | null): boolean {
  return Boolean(accessToken || refreshToken);
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      username: null,
      isAuthenticated: false,
      hasHydrated: false,
      authBootstrapped: false,
      setTokens: (accessToken, refreshToken = null, username = null) =>
        set({
          accessToken,
          refreshToken,
          username: username ?? usernameFromAccessToken(accessToken),
          isAuthenticated: computeIsAuthenticated(accessToken, refreshToken),
          hasHydrated: true,
        }),
      clearAuth: () =>
        set({
          accessToken: null,
          refreshToken: null,
          username: null,
          isAuthenticated: false,
          hasHydrated: true,
        }),
      refreshAccessToken: (accessToken, refreshToken = null, username = null) =>
        set((state) => ({
          accessToken,
          refreshToken: refreshToken ?? state.refreshToken,
          username: username ?? usernameFromAccessToken(accessToken) ?? state.username,
          isAuthenticated: computeIsAuthenticated(accessToken, refreshToken ?? state.refreshToken),
          hasHydrated: true,
        })),
      setAuthBootstrapped: (value) => set({ authBootstrapped: value }),
      getAuthSnapshot: () => get(),
    }),
    {
      name: AUTH_STORAGE_KEY,
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        state.username = usernameFromAccessToken(state.accessToken);
        state.isAuthenticated = computeIsAuthenticated(state.accessToken, state.refreshToken);
        state.hasHydrated = true;
        state.authBootstrapped = false;
      },
    },
  ),
);

/**
 * 다른 탭이 바꾼 토큰을 이 탭에 반영한다 — localStorage 가 원본이다.
 *
 * 서버가 갱신 때마다 refresh 토큰을 바꾸므로(RTR) 탭마다 메모리에 옛 토큰을 들고 있으면, 그 옛 토큰을 다시 보내는 순간 서버가 재사용으로 보고
 * 이 브라우저의 로그인을 끊는다. 다른 탭에서 로그아웃했을 때도 여기서 함께 풀린다.
 */
function syncTokensFromStorage() {
  let stored: { accessToken?: string | null; refreshToken?: string | null } | undefined;
  try {
    stored = JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY) ?? 'null')?.state;
  } catch {
    return;
  }
  const accessToken = stored?.accessToken ?? null;
  const refreshToken = stored?.refreshToken ?? null;
  const current = useAuthStore.getState();
  if (current.accessToken === accessToken && current.refreshToken === refreshToken) return;
  useAuthStore.setState({
    accessToken,
    refreshToken,
    username: usernameFromAccessToken(accessToken),
    isAuthenticated: computeIsAuthenticated(accessToken, refreshToken),
  });
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === AUTH_STORAGE_KEY) syncTokensFromStorage();
  });
}

export const authStoreApi = {
  syncFromStorage: syncTokensFromStorage,
  getAccessToken: () => useAuthStore.getState().accessToken,
  getRefreshToken: () => useAuthStore.getState().refreshToken,
  setTokens: (accessToken: string, refreshToken?: string | null, username?: string | null) =>
    useAuthStore.getState().setTokens(accessToken, refreshToken, username),
  clearAuth: () => useAuthStore.getState().clearAuth(),
  refreshAccessToken: (accessToken: string, refreshToken?: string | null, username?: string | null) =>
    useAuthStore.getState().refreshAccessToken(accessToken, refreshToken, username),
  setAuthBootstrapped: (value: boolean) => useAuthStore.getState().setAuthBootstrapped(value),
};
