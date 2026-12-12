import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { api, TOKEN_KEY, User } from './api';

type Ctx = {
  user: User | null; loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (d: { email: string; password: string; fullName: string; phoneNumber?: string; country: string }) => Promise<void>;
  logout: () => void; refresh: () => Promise<void>;
};
const AuthCtx = createContext<Ctx>(null!);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) { setUser(null); return; }
    try { setUser((await api<{ user: User }>('/auth/me')).user); }
    catch { localStorage.removeItem(TOKEN_KEY); setUser(null); }
  }, []);

  useEffect(() => { refresh().finally(() => setLoading(false)); }, [refresh]);

  const finish = (r: { token: string; user: User }) => { localStorage.setItem(TOKEN_KEY, r.token); setUser(r.user); };
  const login: Ctx['login'] = async (email, password) => finish(await api('/auth/login', 'POST', { email, password }));
  const register: Ctx['register'] = async (d) => finish(await api('/auth/register', 'POST', d));
  const logout = () => { localStorage.removeItem(TOKEN_KEY); setUser(null); };

  return <AuthCtx.Provider value={{ user, loading, login, register, logout, refresh }}>{children}</AuthCtx.Provider>;
}
