export const AUTH_TOKEN_KEY = 'proscore_token';
export const AUTH_USER_KEY = 'proscore_user';
export const AUTH_EXPIRED_EVENT = 'proscore:session-expired';

/**
 * Checks whether a JWT token is malformed or past its `exp` claim on the client clock.
 */
export function isJwtExpired(token: string, clockSkewMs: number = 5000): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 3 || !parts[1]) {
      return true;
    }

    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const decoded = atob(padded);
    const payload = JSON.parse(decoded) as { exp?: unknown };

    if (typeof payload.exp !== 'number') {
      return false;
    }

    return payload.exp * 1000 <= Date.now() + clockSkewMs;
  } catch {
    return true;
  }
}

/**
 * Removes stored auth credentials and optionally notifies active listeners to clear user state.
 */
export function clearStoredSession(notify: boolean = false): void {
  if (typeof window === 'undefined') return;

  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_USER_KEY);

  if (notify) {
    window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
  }
}

/**
 * Returns the stored JWT only if present and not expired locally; clears stale tokens automatically.
 */
export function getValidStoredToken(): string | null {
  if (typeof window === 'undefined') return null;

  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (!token) return null;

  if (isJwtExpired(token)) {
    clearStoredSession(true);
    return null;
  }

  return token;
}
