import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User } from '../types';
import { getUser, login as authLogin, logout as authLogout } from '../services/UserStorage';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, role?: 'DRIVER' | 'OPERATOR' | 'AI_OPERATOR' | 'ADMIN') => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAuthenticated: false,
  login: () => {},
  logout: () => {}
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    setUser(getUser());
  }, []);

  const login = (email: string, role?: 'DRIVER' | 'OPERATOR' | 'AI_OPERATOR' | 'ADMIN') => {
    const newUser = authLogin(email, role);
    setUser(newUser);
  };

  const logout = () => {
    authLogout();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
