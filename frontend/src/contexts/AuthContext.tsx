import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, refreshSession, setAccessToken, setUserChangeHandler } from '../api/client';
import type { AuthResponse, GoogleExtra, RegisterData, User } from '../types/auth';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string, rememberMe: boolean) => Promise<User>;
  adminLogin: (email: string, password: string) => Promise<User>;
  register: (data: RegisterData) => Promise<User>;
  googleLogin: (credential: string, extra?: GoogleExtra) => Promise<User>;
  logout: () => Promise<void>;
  /** Re-reads the account from the server, e.g. to see whether an admin has approved it. */
  reload: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    setUserChangeHandler(setUser);
    refreshSession()
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const accept = useCallback((data: AuthResponse) => {
    queryClient.clear(); // never show one account's cached data to the next
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  }, [queryClient]);

  const login = useCallback(
    async (email: string, password: string, rememberMe: boolean) =>
      accept((await api.post<AuthResponse>('/auth/login', { email, password, rememberMe })).data),
    [accept],
  );

  const adminLogin = useCallback(
    async (email: string, password: string) =>
      accept((await api.post<AuthResponse>('/auth/admin/login', { email, password, rememberMe: false })).data),
    [accept],
  );

  const register = useCallback(
    async (data: RegisterData) => accept((await api.post<AuthResponse>('/auth/register', data)).data),
    [accept],
  );

  const googleLogin = useCallback(
    async (credential: string, extra: GoogleExtra = {}) =>
      accept((await api.post<AuthResponse>('/auth/google', { credential, ...extra })).data),
    [accept],
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setAccessToken(null);
      setUser(null);
      queryClient.clear();
    }
  }, [queryClient]);

  const reload = useCallback(async () => {
    try {
      return (await refreshSession()).user;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, adminLogin, register, googleLogin, logout, reload }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
