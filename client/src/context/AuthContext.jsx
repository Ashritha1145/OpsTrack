import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/endpoints';
import { setAuthToken, setUnauthorizedHandler } from '../api/axiosClient';

const AuthContext = createContext(null);

/**
 * Stores JWT authentication state strictly in memory (React state + Axios interceptor)
 * rather than localStorage to reduce XSS token-theft exposure.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);

  const logout = useCallback(() => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
    });
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const applyAuthSession = useCallback((nextToken, nextUser) => {
    setAuthToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const login = useCallback(
    async (credentials) => {
      const response = await authApi.login(credentials);
      applyAuthSession(response.data.token, response.data.user);
      return response.data.user;
    },
    [applyAuthSession]
  );

  const register = useCallback(
    async (payload) => {
      const response = await authApi.register(payload);
      applyAuthSession(response.data.token, response.data.user);
      return response.data.user;
    },
    [applyAuthSession]
  );

  const refreshProfile = useCallback(async () => {
    if (!token) return null;
    const response = await authApi.me();
    setUser(response.data.user);
    return response.data.user;
  }, [token]);

  const value = {
    user,
    token,
    isAuthenticated: Boolean(token && user),
    isAdmin: user?.role === 'admin',
    login,
    register,
    logout,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
