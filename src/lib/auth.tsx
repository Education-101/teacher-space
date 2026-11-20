import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { api, request } from './api';
import { registerForPush, unregisterPush } from './push';
import type { User } from './types';

/** The signed-in teacher and the number of unread notices. */
type Ctx = {
  ready: boolean;
  user: User | null;
  unread: number;
  refreshUnread: () => void;
  signIn: (login: string, password: string) => Promise<string | null>;
  /** the school's one-time password was just typed: no need to ask for it again */
  knowsCurrentPassword: boolean;
  /** `current` may be empty when the app already knows it */
  changePassword: (current: string, next: string) => Promise<string | null>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<Ctx>(null as unknown as Ctx);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [unread, setUnread] = useState(0);
  // kept in memory only, between signing in and choosing a new password
  const oneTimePassword = useRef<string | null>(null);

  const forget = useCallback(async () => {
    await api.setToken(null);
    setUser(null);
    setUnread(0);
  }, []);

  const refreshUnread = useCallback(async () => {
    const r = await request<{ unread: number }>('GET', '/me/notifications');
    if (r.success) setUnread(r.data.unread);
  }, []);

  // start: a saved sign-in still valid? (an expired one answers 401 → onExpired)
  useEffect(() => {
    api.onExpired(() => {
      forget();
    });
    (async () => {
      if (await api.load()) {
        const me = await request<User>('GET', '/auth/me');
        if (me.success && me.data.role === 'TEACHER') setUser(me.data);
      }
      setReady(true);
    })();
  }, [forget]);

  useEffect(() => {
    if (!user || user.mustChangePassword) return;
    registerForPush();
    refreshUnread();
    const timer = setInterval(refreshUnread, 60_000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshUnread();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [user, refreshUnread]);

  const signIn = useCallback(async (login: string, password: string) => {
    const r = await request<{ token: string; user: User }>('POST', '/auth/login', { email: login, password, space: 'teacher' });
    if (!r.success) return r.error;
    await api.setToken(r.data.token);
    oneTimePassword.current = r.data.user.mustChangePassword ? password : null;
    setUser(r.data.user);
    return null;
  }, []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    const r = await request<null>('PUT', '/auth/password', { currentPassword: currentPassword || oneTimePassword.current || '', newPassword });
    if (!r.success) return r.error;
    oneTimePassword.current = null;
    setUser((u) => u && { ...u, mustChangePassword: false });
    return null;
  }, []);

  const signOut = useCallback(async () => {
    await unregisterPush();
    await request('POST', '/auth/logout');
    oneTimePassword.current = null;
    await forget();
  }, [forget]);

  const value = useMemo<Ctx>(
    () => ({
      ready,
      user,
      unread,
      refreshUnread,
      signIn,
      knowsCurrentPassword: !!user?.mustChangePassword && oneTimePassword.current !== null,
      changePassword,
      signOut,
    }),
    [ready, user, unread, refreshUnread, signIn, changePassword, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
