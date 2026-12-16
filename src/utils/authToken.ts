type JwtPayload = {
  exp?: number;
  sub?: string;
  username?: string;
  /** 관리자 웹 역할(ROLE_ADMIN 등). 옛 토큰은 auth 에만 있다 */
  role?: string;
  auth?: string;
  userId?: number;
  name?: string;
};

/** base64url 조각을 UTF-8 문자열로 — 이름 같은 한글 클레임이 깨지지 않게 */
function decodeSegment(segment: string): string {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function parseJwtPayload(token: string | null | undefined): JwtPayload | null {
  if (!token) return null;
  try {
    const segment = token.split('.')[1];
    if (!segment) return null;
    return JSON.parse(decodeSegment(segment)) as JwtPayload;
  } catch {
    return null;
  }
}

/** Returns true when token is missing, malformed, or past expiry (with optional skew). */
export function isAccessTokenExpired(token: string | null | undefined, skewSeconds = 30): boolean {
  if (!token) return true;
  const payload = parseJwtPayload(token);
  if (!payload?.exp) return false;
  const expiresAtMs = payload.exp * 1000;
  return Date.now() >= expiresAtMs - skewSeconds * 1000;
}

export function usernameFromAccessToken(token: string | null | undefined): string | null {
  const payload = parseJwtPayload(token);
  return payload?.sub ?? payload?.username ?? null;
}
