'use client';

import React, { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiHttpError } from '@/lib/api';
import {
  AUTH_EXPIRED_EVENT,
  AUTH_TOKEN_KEY,
  AUTH_USER_KEY,
  clearStoredSession,
  getValidStoredToken,
} from '@/lib/authSession';
import {
  ChangePasswordRequest,
  LoginRequest,
  RegisterRequest,
  UpdateProfileRequest,
  UserResponse,
  UserRole,
} from '@/types/user';

const emptySubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

function getDashboardPathForRole(role?: UserRole): string {
  switch (role) {
    case 'ADMIN':
      return '/admin/dashboard';
    case 'TEACHER':
      return '/teacher/dashboard';
    case 'PROFESSIONAL':
      return '/professional/dashboard';
    case 'STUDENT':
    default:
      return '/student/dashboard';
  }
}

interface AuthContextType {
  user: UserResponse | null;
  loading: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest, photo?: File | null) => Promise<UserResponse>;
  logout: () => Promise<void>;
  updateProfile: (data: UpdateProfileRequest) => Promise<void>;
  changePassword: (data: ChangePasswordRequest) => Promise<void>;
  getDashboardPath: (role?: UserRole) => string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const router = useRouter();

  const getDashboardPath = (role?: UserRole): string =>
    getDashboardPathForRole(role || user?.role);

  useEffect(() => {
    let mounted = true;

    const handleSessionExpired = () => {
      if (!mounted) return;
      setUser(null);
      setLoading(false);
    };

    window.addEventListener(AUTH_EXPIRED_EVENT, handleSessionExpired);

    const initAuth = async () => {
      const token = getValidStoredToken();
      if (token) {
        try {
          const currentUser = await api.getCurrentUser();
          if (mounted) {
            setUser(currentUser);
            localStorage.setItem(AUTH_USER_KEY, JSON.stringify(currentUser));
          }
        } catch (err) {
          clearStoredSession(false);
          if (mounted) {
            setUser(null);
          }
          // Only warn for unexpected server/network failures; 401/403 expired sessions clear silently.
          const isAuthRejection =
            err instanceof ApiHttpError && (err.status === 401 || err.status === 403);
          if (!isAuthRejection) {
            console.warn(
              'Unable to restore session on startup:',
              err instanceof Error ? err.message : err
            );
          }
        }
      } else if (mounted) {
        setUser(null);
      }

      if (mounted) {
        setLoading(false);
      }
    };

    initAuth();

    return () => {
      mounted = false;
      window.removeEventListener(AUTH_EXPIRED_EVENT, handleSessionExpired);
    };
  }, []);

  const login = async (credentials: LoginRequest) => {
    const res = await api.login(credentials);
    localStorage.setItem(AUTH_TOKEN_KEY, res.token);
    const userInfo: UserResponse = {
      id: res.id,
      fullName: res.fullName,
      email: res.email,
      role: res.role,
      approvalStatus: res.approvalStatus,
      createdAt: new Date().toISOString(),
    };
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(userInfo));
    setUser(userInfo);
    router.push(getDashboardPath(res.role));
  };

  const register = async (
    data: RegisterRequest,
    photo?: File | null
  ): Promise<UserResponse> => {
    const createdUser = await api.register(data, photo);
    // Backend sets public registrations to PENDING approval; only auto-login if APPROVED
    if (createdUser.approvalStatus === 'APPROVED') {
      await login({ email: data.email, password: data.password });
    }
    return createdUser;
  };

  const logout = async () => {
    try {
      if (getValidStoredToken()) {
        await api.logout();
      }
    } catch {
      // Proceed with client logout even if token/session already expired
    } finally {
      clearStoredSession(false);
      setUser(null);
      router.push('/login');
    }
  };

  const updateProfile = async (data: UpdateProfileRequest) => {
    const updated = await api.updateProfile(data);
    setUser(updated);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(updated));
  };

  const changePassword = async (data: ChangePasswordRequest) => {
    await api.changePassword(data);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        updateProfile,
        changePassword,
        getDashboardPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  // Keep user=null and loading=true until this consumer's own fiber finishes hydration,
  // preventing SSR/client mismatches inside deferred Suspense boundaries (e.g. Navbar).
  if (!hydrated) {
    return {
      ...context,
      user: null,
      loading: true,
      getDashboardPath: (role?: UserRole) => getDashboardPathForRole(role),
    };
  }

  return context;
};
