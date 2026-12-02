import React, { createContext, useContext, useState } from 'react';
import api, { errorMessage } from '../api/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('token'));

  const saveSession = (data) => {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
  };

  const login = async (loginName, password) => {
    const isEmail = loginName.includes('@');
    const payload = isEmail ? { email: loginName, password } : { username: loginName, password };
    const response = await api.post('/api/v1/user/login', payload);
    saveSession(response.data);
    return response.data;
  };

  const signup = async (username, email, password) => {
    await api.post('/api/v1/user/signup', { username, email, password });
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, isAuthenticated: Boolean(token), login, signup, logout, errorMessage }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
