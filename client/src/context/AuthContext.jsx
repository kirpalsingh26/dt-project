import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('scc_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('scc_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('scc_token')));

  const persistSession = useCallback((nextToken, nextUser) => {
    if (nextToken && nextUser) {
      localStorage.setItem('scc_token', nextToken);
      localStorage.setItem('scc_user', JSON.stringify(nextUser));
      setToken(nextToken);
      setUser(nextUser);
      connectSocket(nextToken);
    } else {
      localStorage.removeItem('scc_token');
      localStorage.removeItem('scc_user');
      setToken(null);
      setUser(null);
      disconnectSocket();
    }
  }, []);

  const refreshMe = useCallback(async () => {
    const activeToken = localStorage.getItem('scc_token');
    if (!activeToken) {
      setLoading(false);
      return null;
    }
    try {
      const res = await api.get('/auth/me');
      const freshUser = res.data.data.user;
      localStorage.setItem('scc_user', JSON.stringify(freshUser));
      setUser(freshUser);
      connectSocket(activeToken);
      return freshUser;
    } catch {
      persistSession(null, null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [persistSession]);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (credentials) => {
    const res = await api.post('/auth/login', credentials);
    const { token: newToken, user: newUser } = res.data.data;
    persistSession(newToken, newUser);
    return newUser;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    const { token: newToken, user: newUser } = res.data.data;
    persistSession(newToken, newUser);
    return newUser;
  };

  const updateUserLocal = (updatedUser) => {
    localStorage.setItem('scc_user', JSON.stringify(updatedUser));
    setUser(updatedUser);
  };

  const logout = () => {
    persistSession(null, null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
        refreshMe,
        updateUserLocal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
