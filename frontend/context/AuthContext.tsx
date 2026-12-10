'use client';

import React, { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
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
    const initAuth = async () => {
      const token = localStorage.getItem('proscore_token');
      if (token) {
        try {
          const currentUser = await api.getCurrentUser();
          setUser(currentUser);
          localStorage.setItem('proscore_user', JSON.stringify(currentUser));
        } catch (err) {
          console.error('Session expired or invalid:', err);
          localStorage.removeItem('proscore_token');
          localStorage.removeItem('proscore_user');
          setUser(null);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (credentials: LoginRequest) => {
    const res = await api.login(credentials);
    localStorage.setItem('proscore_token', res.token);
    const userInfo: UserResponse = {
      id: res.id,
      fullName: res.fullName,
      email: res.email,
      role: res.role,
      approvalStatus: res.approvalStatus,
      createdAt: new Date().toISOString(),
    };
    localStorage.setItem('proscore_user', JSON.stringify(userInfo));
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
      if (localStorage.getItem('proscore_token')) {
        await api.logout();
      }
    } catch {
      // Proceed with client logout even if token/session already expired
    } finally {
      localStorage.removeItem('proscore_token');
      localStorage.removeItem('proscore_user');
      setUser(null);
      router.push('/login');
    }
  };

  const updateProfile = async (data: UpdateProfileRequest) => {
    const updated = await api.updateProfile(data);
    setUser(updated);
    localStorage.setItem('proscore_user', JSON.stringify(updated));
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
