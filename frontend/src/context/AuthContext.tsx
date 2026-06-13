import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../services/api';
import { User } from '../types';

export type UserRole = User['role'];

export interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string, role?: UserRole) => Promise<User>;
  logout: () => void;
  setSession: (user: User | null, token?: string | null) => void;
  refreshSession: () => Promise<User | null>;
  hasRole: (requiredRole: UserRole | UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const LOCAL_STORAGE_AUTH_USER = 'telfresh_auth_user';
const LOCAL_STORAGE_AUTH_TOKEN = 'telfresh_auth_token';
const LEGACY_LOCAL_STORAGE_AUTH_TOKEN = 'telfresh_token';
const LEGACY_LOCAL_STORAGE_AUTH_USER = 'telfresh_user';

function decodeJwtPayload(token: string): { id: string; email: string; role: UserRole } | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;

    const payload = parts[1];
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + (4 - (base64.length % 4)) % 4, '=');

    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => `%${('00' + c.charCodeAt(0).toString(16)).slice(-2)}`)
        .join('')
    );

    const parsed = JSON.parse(json) as Partial<{ id: string; email: string; role: UserRole }>;
    if (!parsed.id || !parsed.email || !parsed.role) return null;

    return {
      id: String(parsed.id),
      email: String(parsed.email),
      role: parsed.role,
    };
  } catch {
    return null;
  }
}

function getStoredUser(): User | null {
  if (typeof window === 'undefined') return null;

  const saved =
    window.localStorage.getItem(LOCAL_STORAGE_AUTH_USER) ||
    window.localStorage.getItem(LEGACY_LOCAL_STORAGE_AUTH_USER);

  if (saved) {
    try {
      return JSON.parse(saved) as User;
    } catch {
      return null;
    }
  }

  const token = getStoredToken();
  if (!token) return null;

  const decoded = decodeJwtPayload(token);
  if (!decoded) return null;

  return {
    id: decoded.id,
    name: decoded.email.split('@')[0] || decoded.email,
    email: decoded.email,
    role: decoded.role,
  };
}

function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;

  return (
    window.localStorage.getItem(LOCAL_STORAGE_AUTH_TOKEN) ||
    window.localStorage.getItem(LEGACY_LOCAL_STORAGE_AUTH_TOKEN)
  );
}

function areUsersEqual(left: User | null, right: User | null): boolean {
  if (left === right) return true;
  if (!left || !right) return false;

  return (
    left.id === right.id &&
    left.name === right.name &&
    left.email === right.email &&
    left.role === right.role &&
    left.avatar === right.avatar &&
    left.phone === right.phone
  );
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => getStoredUser());
  const [token, setToken] = useState<string | null>(() => getStoredToken());

  const syncFromStorage = useCallback(() => {
    const nextUser = getStoredUser();
    const nextToken = getStoredToken();

    setUser((prevUser) => (areUsersEqual(prevUser, nextUser) ? prevUser : nextUser));
    setToken((prevToken) => (prevToken === nextToken ? prevToken : nextToken));
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    syncFromStorage();

    const intervalId = window.setInterval(syncFromStorage, 500);
    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === LOCAL_STORAGE_AUTH_USER ||
        event.key === LOCAL_STORAGE_AUTH_TOKEN ||
        event.key === LEGACY_LOCAL_STORAGE_AUTH_USER ||
        event.key === LEGACY_LOCAL_STORAGE_AUTH_TOKEN
      ) {
        syncFromStorage();
      }
    };

    window.addEventListener('storage', handleStorage);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('storage', handleStorage);
    };
  }, [syncFromStorage]);

  const setSession = useCallback((nextUser: User | null, nextToken?: string | null) => {
    if (typeof window === 'undefined') return;

    if (nextUser) {
      window.localStorage.setItem(LOCAL_STORAGE_AUTH_USER, JSON.stringify(nextUser));
      window.localStorage.setItem(LEGACY_LOCAL_STORAGE_AUTH_USER, JSON.stringify(nextUser));
    } else {
      window.localStorage.removeItem(LOCAL_STORAGE_AUTH_USER);
      window.localStorage.removeItem(LEGACY_LOCAL_STORAGE_AUTH_USER);
    }

    if (nextToken) {
      window.localStorage.setItem(LOCAL_STORAGE_AUTH_TOKEN, nextToken);
      window.localStorage.setItem(LEGACY_LOCAL_STORAGE_AUTH_TOKEN, nextToken);
    } else {
      window.localStorage.removeItem(LOCAL_STORAGE_AUTH_TOKEN);
      window.localStorage.removeItem(LEGACY_LOCAL_STORAGE_AUTH_TOKEN);
    }

    setUser(nextUser);
    setToken(nextToken ?? null);
  }, []);

  const login = useCallback(
    async (email: string, password: string, role: UserRole = 'user') => {
      void role;
      const result = await authApi.login(email, password);
      setSession(result.user, result.token);
      return result.user;
    },
    [setSession]
  );

  const logout = useCallback(() => {
    setSession(null, null);
  }, [setSession]);

  const refreshSession = useCallback(async () => {
    try {
      const refreshed = await authApi.refreshSession();
      setSession(refreshed.user, refreshed.token);
      return refreshed.user;
    } catch {
      logout();
      return null;
    }
  }, [logout, setSession]);

  const hasRole = useCallback(
    (requiredRole: UserRole | UserRole[]) => {
      if (!user) return false;

      if (Array.isArray(requiredRole)) {
        return requiredRole.includes(user.role);
      }

      return user.role === requiredRole;
    },
    [user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      login,
      logout,
      setSession,
      refreshSession,
      hasRole,
    }),
    [user, token, login, logout, setSession, refreshSession, hasRole]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
};
