import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User, AuthState, LoginCredentials, SignupData } from '../types';
import { login, signup, logout, getAuthState } from '../services/authService';

interface AuthContextType {
  authState: AuthState;
  currentUser: User | null;
  isAuthenticated: boolean;
  isDoctor: boolean;
  isPatient: boolean;
  loginUser: (credentials: LoginCredentials) => Promise<void>;
  signupUser: (data: SignupData) => Promise<void>;
  logoutUser: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: true,
  });

  useEffect(() => {
    const state = getAuthState();
    setAuthState({ ...state, isLoading: false });
  }, []);

  const loginUser = useCallback(async (credentials: LoginCredentials) => {
    const { user, token } = await login(credentials);
    setAuthState({ user, token, isAuthenticated: true, isLoading: false });
  }, []);

  const signupUser = useCallback(async (data: SignupData) => {
    const { user, token } = await signup(data);
    setAuthState({ user, token, isAuthenticated: true, isLoading: false });
  }, []);

  const logoutUser = useCallback(() => {
    logout();
    setAuthState({ user: null, token: null, isAuthenticated: false, isLoading: false });
  }, []);

  const value: AuthContextType = {
    authState,
    currentUser: authState.user,
    isAuthenticated: authState.isAuthenticated,
    isDoctor: authState.user?.role === 'doctor',
    isPatient: authState.user?.role === 'patient',
    loginUser,
    signupUser,
    logoutUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}