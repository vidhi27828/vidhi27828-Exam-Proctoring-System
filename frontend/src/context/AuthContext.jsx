import { createContext, useContext, useEffect, useState } from 'react';
import { login as apiLogin, register as apiRegister } from '../api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem('proctorai_token'));
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('proctorai_user');
    return stored ? JSON.parse(stored) : null;
  });

  useEffect(() => {
    if (token) localStorage.setItem('proctorai_token', token);
    else localStorage.removeItem('proctorai_token');
  }, [token]);

  useEffect(() => {
    if (user) localStorage.setItem('proctorai_user', JSON.stringify(user));
    else localStorage.removeItem('proctorai_user');
  }, [user]);

  const signIn = async ({ username, password, role }) => {
    const response = await apiLogin({ username, password, role });
    setToken(response.token);
    setUser({ username: response.username, role: response.role });
    return response;
  };

  const signUp = async ({ username, email, password, role }) => {
    const response = await apiRegister({ username, email, password, role });
    setToken(response.token);
    setUser({ username: response.username, role: response.role });
    return response;
  };

  const signOut = () => {
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ token, user, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
