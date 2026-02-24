import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from './api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [isConfigured, setIsConfigured] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check initial setup status
  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    try {
      const { data } = await api.get('/setup-status');
      setIsConfigured(data.isConfigured);
    } catch (e) {
      console.error("Failed to check status", e);
    } finally {
      setLoading(false);
    }
  };

  const login = async (password) => {
    try {
      const { data } = await api.post('/login', { password });
      setToken(data.token);
      localStorage.setItem('token', data.token);
      return true;
    } catch (e) {
      return false;
    }
  };

  const setup = async (password, botToken, adminChatId) => {
    try {
      await api.post('/setup', { password, botToken, adminChatId });
      setIsConfigured(true);
      return true;
    } catch (e) {
      return false;
    }
  };

  const logout = () => {
    setToken(null);
    localStorage.removeItem('token');
  };

  return (
    <AuthContext.Provider value={{ token, isConfigured, loading, login, logout, setup, checkStatus }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
