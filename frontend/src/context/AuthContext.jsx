import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/axiosClient';
import { siteStorage } from '../api/siteStorage';

const AuthContext = createContext(null);

const safeParse = (raw) => {
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    siteStorage.removeItem('user');
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(siteStorage.getItem('token'));
  const [user, setUser] = useState(() => safeParse(siteStorage.getItem('user')));

  // C6: Validate token with server on mount — prevents localStorage role tampering
  useEffect(() => {
    if (!token) return;

    api.get('/auth/me')
      .then(({ data }) => {
        setUser(data.user);
        siteStorage.setItem('user', JSON.stringify(data.user));
      })
      .catch(() => {
        // Token expired or invalid — force logout
        setToken(null);
        setUser(null);
        siteStorage.removeItem('token');
        siteStorage.removeItem('user');
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const persist = (newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
    siteStorage.setItem('token', newToken);
    siteStorage.setItem('user', JSON.stringify(newUser));
  };

  const login = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    persist(data.token, data.user);
    return data;
  };

  const signup = async (payload) => {
    const { data } = await api.post('/auth/signup', payload);
    persist(data.token, data.user);
    return data;
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    siteStorage.setItem('user', JSON.stringify(updatedUser));
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    siteStorage.removeItem('token');
    siteStorage.removeItem('user');
  };

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token),
      login,
      signup,
      updateUser,
      logout
    }),
    [token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
