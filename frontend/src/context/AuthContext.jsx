import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, userApi } from '../services/api';
import { useSettings } from './SettingsContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { update: updateSettings } = useSettings();

  // apply preferences saved on the account (e.g. from another device)
  useEffect(() => {
    const p = user?.preferences;
    if (!p) return;
    const patch = { sound: p.sound };
    if (p.theme && p.theme !== 'system') patch.theme = p.theme;
    updateSettings(patch, { sync: false });
  }, [user?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    authApi
      .me()
      .then(({ user }) => setUser(user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
    const onUnauthorized = () => setUser(null);
    window.addEventListener('chatx:unauthorized', onUnauthorized);
    return () => window.removeEventListener('chatx:unauthorized', onUnauthorized);
  }, []);

  const login = useCallback(async (credentials) => {
    const { user } = await authApi.login(credentials);
    setUser(user);
    return user;
  }, []);

  const register = useCallback(async (formData) => {
    const { user } = await authApi.register(formData);
    setUser(user);
    return user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const updateProfile = useCallback(async (formData) => {
    const { user } = await userApi.updateProfile(formData);
    setUser(user);
    return user;
  }, []);

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, register, logout, updateProfile }}>{children}</AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
