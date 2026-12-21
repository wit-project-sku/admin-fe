import axios, { type AxiosError, type AxiosInstance, type AxiosRequestConfig, AxiosHeaders } from 'axios';
import { authStoreApi } from '../stores/authStore';
import { isAccessTokenExpired } from './authToken';
import { parseAuthSessionResponse } from './authResponse';

const PUBLIC_API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const LOCAL_API_BASE_URL = import.meta.env.VITE_API_LOCAL_URL;
const PRIVATE_API_BASE_URL = import.meta.env.VITE_APP_API_URL || PUBLIC_API_BASE_URL;
/** 업무노트 서버(wit-worknote-be) — 관리자 웹 토큰을 그대로 보낸다. */
const WORKNOTE_API_BASE_URL = import.meta.env.VITE_WORKNOTE_API_URL;
const REQUEST_TIMEOUT = 30000;
/**
 * 파일이 실린 요청(multipart)의 타임아웃 — 2분.
 *
 * 조회·저장은 30초면 충분하지만 업로드는 회선이 결정한다. 30초였을 때 의상 사진 교체가 전송 도중
 * 끊겨, 서버에는 닿지도 못한 채 nginx 에 `400 · 본문 0바이트`로 찍혔다(2026-09-17 운영). 그래서
 * 파일이 실린 요청만 늘린다 — 전역을 늘리면 응답 없는 조회까지 2분을 기다리게 된다.
 */
const UPLOAD_TIMEOUT = 120000;
const REFRESH_ENDPOINT = '/auths/refresh';
const LOGOUT_ENDPOINT = '/auths/logout';

/** FormData(=파일 업로드)면 타임아웃을 늘린다. 업로드 훅이 15곳이라 인스턴스에서 한 번에 건다. */
const withUploadTimeout = (instance: AxiosInstance): AxiosInstance => {
  instance.interceptors.request.use((config) => {
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      config.timeout = UPLOAD_TIMEOUT;
    }
    return config;
  });
  return instance;
};

const createApiInstance = (baseURL: string | undefined, options: AxiosRequestConfig = {}): AxiosInstance =>
  withUploadTimeout(
    axios.create({
      baseURL,
      timeout: REQUEST_TIMEOUT,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    }),
  );

const publicApi = createApiInstance(PUBLIC_API_BASE_URL);
const localApi = createApiInstance(LOCAL_API_BASE_URL);
const privateApi = createApiInstance(PRIVATE_API_BASE_URL);
const worknoteApi = createApiInstance(WORKNOTE_API_BASE_URL);

const attachAccessToken = (instance: AxiosInstance) =>
  instance.interceptors.request.use(
    (config) => {
      const token = authStoreApi.getAccessToken();

      if (token) {
        const headers = AxiosHeaders.from(config.headers ?? {});
        headers.set('Authorization', `Bearer ${token}`);
        config.headers = headers;
      }

      return config;
    },
    (error) => Promise.reject(error),
  );
attachAccessToken(privateApi);
attachAccessToken(worknoteApi);

let isRefreshing = false;
let refreshSubscribers: ((token: string) => void)[] = [];

const subscribeTokenRefresh = (callback: (token: string) => void) => {
  refreshSubscribers.push(callback);
};

const onRefreshed = (newToken: string) => {
  refreshSubscribers.forEach((callback) => callback(newToken));
  refreshSubscribers = [];
};

const forceLogout = () => {
  authStoreApi.clearAuth();
  window.location.hash = '#/admin/login';
};

export const extractTokenFromRefreshBody = (raw: unknown) => parseAuthSessionResponse(raw)?.accessToken ?? null;

/**
 * 브라우저 안에서 갱신을 한 번에 하나만 한다(탭이 여럿이어도). 같은 refresh 토큰을 두 탭이 함께 보내면 하나는 서버에서 '이미 쓴 토큰'이 되기
 * 때문이다. Web Locks 가 없는 브라우저는 탭 안에서만 막는다(`isRefreshing`).
 */
const withRefreshLock = <T>(task: () => Promise<T>): Promise<T> =>
  typeof navigator !== 'undefined' && navigator.locks
    ? navigator.locks.request('admin-auth-refresh', task)
    : task();

/**
 * `/auths/refresh` 로 토큰을 새로 받아 저장한다. 401 처리와 첫 화면 부트스트랩이 함께 쓴다.
 *
 * 서버는 갱신할 때마다 refresh 토큰도 바꾸고(RTR) 미사용 기한을 다시 늘린다. 그래서 잠금을 잡은 뒤 저장소를 다시 읽어, 다른 탭이 이미
 * 갱신했으면 서버를 부르지 않고 그 토큰을 쓴다.
 */
export async function performTokenRefresh(): Promise<string> {
  const startedWith = authStoreApi.getRefreshToken();
  if (!startedWith) {
    throw new Error('리프레시 토큰이 없습니다.');
  }

  if (isRefreshing) {
    return new Promise((resolve, reject) => {
      subscribeTokenRefresh((newToken) => resolve(newToken));
      setTimeout(() => reject(new Error('토큰 재발급 대기 시간이 초과되었습니다.')), REQUEST_TIMEOUT);
    });
  }

  isRefreshing = true;
  try {
    return await withRefreshLock(async () => {
      authStoreApi.syncFromStorage();
      const refreshToken = authStoreApi.getRefreshToken();
      const accessToken = authStoreApi.getAccessToken();
      if (!refreshToken) {
        throw new Error('리프레시 토큰이 없습니다.');
      }
      if (refreshToken !== startedWith && accessToken && !isAccessTokenExpired(accessToken)) {
        onRefreshed(accessToken);
        return accessToken;
      }

      const res = await publicApi.post(REFRESH_ENDPOINT, { refreshToken });
      const session = parseAuthSessionResponse(res.data);
      if (!session?.accessToken) {
        throw new Error('리프레시 응답에 토큰이 없습니다.');
      }
      authStoreApi.refreshAccessToken(session.accessToken, session.refreshToken, session.username);
      onRefreshed(session.accessToken);
      return session.accessToken;
    });
  } finally {
    isRefreshing = false;
  }
}

/**
 * 서버에 이 브라우저의 로그아웃을 알린다(그 브라우저의 로그인만 끊긴다). 실패해도 화면 로그아웃은 그대로 진행한다 —
 * 토큰은 이 브라우저에서 지워지므로 아무도 다시 쓸 수 없다.
 */
export async function logoutFromServer(): Promise<void> {
  const accessToken = authStoreApi.getAccessToken();
  if (!accessToken || isAccessTokenExpired(accessToken, 0)) return;
  try {
    await publicApi.post(LOGOUT_ENDPOINT, null, {
      headers: { Authorization: `Bearer ${accessToken}` },
      timeout: 5000,
    });
  } catch {
    // 화면 로그아웃을 막지 않는다
  }
}

/**
 * On reload, silently renew an expired/missing access token when a refresh token is still valid.
 * Returns true when the session should be treated as authenticated.
 */
export async function bootstrapAuthSession(): Promise<boolean> {
  const accessToken = authStoreApi.getAccessToken();
  const refreshToken = authStoreApi.getRefreshToken();

  if (!refreshToken) {
    return Boolean(accessToken);
  }

  if (accessToken && !isAccessTokenExpired(accessToken)) {
    return true;
  }

  try {
    await performTokenRefresh();
    return true;
  } catch {
    authStoreApi.clearAuth();
    return false;
  }
}

/** 401 이면 토큰을 한 번 갱신하고 같은 요청을 다시 보낸다. 갱신이 안 되면 로그인으로. */
const retryOnUnauthorized = (instance: AxiosInstance) =>
  instance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const { response, config } = error;

      if (!response || !config) {
        return Promise.reject(error);
      }

      if (response.status !== 401 || config._retry) {
        return Promise.reject(error);
      }

      config._retry = true;

      const refreshToken = authStoreApi.getRefreshToken();
      if (!refreshToken) {
        forceLogout();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          subscribeTokenRefresh((newToken) => {
            const headers = AxiosHeaders.from(config.headers ?? {});
            headers.set('Authorization', `Bearer ${newToken}`);
            config.headers = headers;
            instance(config).then(resolve).catch(reject);
          });
        });
      }

      try {
        const newToken = await performTokenRefresh();
        const headers = AxiosHeaders.from(config.headers ?? {});
        headers.set('Authorization', `Bearer ${newToken}`);
        config.headers = headers;
        return instance(config);
      } catch (refreshError) {
        forceLogout();
        return Promise.reject(refreshError);
      }
    },
  );
retryOnUnauthorized(privateApi);
retryOnUnauthorized(worknoteApi);

const unwrap = <T = unknown>(promise: Promise<{ data: T }>) => promise.then((res) => res.data);

export const APIService = {
  public: {
    get: <T = unknown>(url: string, config?: AxiosRequestConfig) => unwrap<T>(publicApi.get<T>(url, config)),
    post: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
      unwrap<T>(publicApi.post<T>(url, data, config)),
    put: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
      unwrap<T>(publicApi.put<T>(url, data, config)),
    patch: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
      unwrap<T>(publicApi.patch<T>(url, data, config)),
    delete: <T = unknown>(url: string, config?: AxiosRequestConfig) => unwrap<T>(publicApi.delete<T>(url, config)),
  },
  local: {
    get: <T = unknown>(url: string, config?: AxiosRequestConfig) => unwrap<T>(localApi.get<T>(url, config)),
    post: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
      unwrap<T>(localApi.post<T>(url, data, config)),
    put: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
      unwrap<T>(localApi.put<T>(url, data, config)),
    patch: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
      unwrap<T>(localApi.patch<T>(url, data, config)),
    delete: <T = unknown>(url: string, config?: AxiosRequestConfig) => unwrap<T>(localApi.delete<T>(url, config)),
  },
  worknote: {
    get: <T = unknown>(url: string, config?: AxiosRequestConfig) => unwrap<T>(worknoteApi.get<T>(url, config)),
    post: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
      unwrap<T>(worknoteApi.post<T>(url, data, config)),
    put: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
      unwrap<T>(worknoteApi.put<T>(url, data, config)),
    delete: <T = unknown>(url: string, config?: AxiosRequestConfig) => unwrap<T>(worknoteApi.delete<T>(url, config)),
  },
  private: {
    get: <T = unknown>(url: string, config?: AxiosRequestConfig) => unwrap<T>(privateApi.get<T>(url, config)),
    post: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
      unwrap<T>(privateApi.post<T>(url, data, config)),
    put: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
      unwrap<T>(privateApi.put<T>(url, data, config)),
    patch: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
      unwrap<T>(privateApi.patch<T>(url, data, config)),
    delete: <T = unknown>(url: string, config?: AxiosRequestConfig) => unwrap<T>(privateApi.delete<T>(url, config)),
  },
};

export default { public: publicApi, local: localApi, private: privateApi, worknote: worknoteApi };
