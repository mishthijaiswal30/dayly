import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getStoredToken, setStoredToken } from '../utils/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(null);
  const [targets, setTargets] = useState(null);
  const [loading, setLoading] = useState(Boolean(getStoredToken()));
  const [theme, setTheme] = useState(() => localStorage.getItem('dayly_theme') || 'light');

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('dayly_theme', theme);
  }, [theme]);

  const refreshProfile = useCallback(async () => {
    if (!getStoredToken()) {
      setUser(null);
      setTargets(null);
      setLoading(false);
      return;
    }
    try {
      const [{ user: me }, { targets: t }] = await Promise.all([api.getMe(), api.getTargets()]);
      setUser(me);
      setTargets(t);
      if (me?.theme) setTheme(me.theme);
    } catch {
      setStoredToken(null);
      setToken(null);
      setUser(null);
      setTargets(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (credentials) => {
    const data = await api.login(credentials);
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    setTargets(data.targets);
    if (data.user?.theme) setTheme(data.user.theme);
    return data;
  };

  const register = async (payload) => {
    const data = await api.register(payload);
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    setTargets(data.targets);
    if (data.user?.theme) setTheme(data.user.theme);
    return data;
  };

  const updateProfile = async (payload) => {
    const data = await api.updateMe(payload);
    setUser(data.user);
    setTargets(data.targets);
    if (data.user?.theme) setTheme(data.user.theme);
    return data;
  };

  const toggleTheme = async () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (token) {
      try {
        await updateProfile({ theme: next });
      } catch {
        // local toggle already applied
      }
    }
  };

  const logout = async () => {
    try {
      if (token) await api.logout();
    } catch {
      // ignore
    }
    setStoredToken(null);
    setToken(null);
    setUser(null);
    setTargets(null);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        targets,
        loading,
        theme,
        toggleTheme,
        login,
        register,
        logout,
        updateProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
