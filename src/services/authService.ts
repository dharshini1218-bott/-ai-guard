// ============================================
// MedGuard AI - Auth Service
// JWT simulation for browser environment
// ============================================

import type { User, LoginCredentials, SignupData, AuthState } from '../types';
import {
  getUsers, createUser, getUserByEmail,
  getCurrentUser, setCurrentUser, setToken, getToken, clearAuth
} from './db';

// Simple hash for demo (in production: bcrypt on server)
async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + 'medguard_salt_2024');
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const newHash = await hashPassword(password);
  return newHash === hash;
}

// Simple JWT-like token generator
function generateToken(user: User): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      role: user.role,
      iat: Date.now(),
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
    })
  );
  const signature = btoa(`${header}.${payload}.medguard_secret`);
  return `${header}.${payload}.${signature}`;
}

function decodeToken(token: string): { sub: string; exp: number; role: string } | null {
  try {
    const [, payload] = token.split('.');
    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
}

export function isTokenValid(token: string): boolean {
  const decoded = decodeToken(token);
  if (!decoded) return false;
  return decoded.exp > Date.now();
}

export async function signup(data: SignupData): Promise<{ user: User; token: string }> {
  const existing = getUserByEmail(data.email);
  if (existing) throw new Error('Email already registered');

  const hashedPassword = await hashPassword(data.password);
  const user: User = {
    id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    name: data.name,
    email: data.email,
    password: hashedPassword,
    role: data.role,
    emergencyContactName: data.emergencyContactName,
    emergencyContactPhone: data.emergencyContactPhone,
    createdAt: new Date().toISOString(),
  };

  createUser(user);
  const token = generateToken(user);
  setCurrentUser(user);
  setToken(token);

  return { user, token };
}

export async function login(credentials: LoginCredentials): Promise<{ user: User; token: string }> {
  const user = getUserByEmail(credentials.email);
  if (!user) throw new Error('Invalid email or password');

  const valid = await verifyPassword(credentials.password, user.password);
  if (!valid) throw new Error('Invalid email or password');

  const token = generateToken(user);
  setCurrentUser(user);
  setToken(token);

  return { user, token };
}

export function logout(): void {
  clearAuth();
}

export function getAuthState(): AuthState {
  const token = getToken();
  const user = getCurrentUser();

  if (token && user && isTokenValid(token)) {
    return { user, token, isAuthenticated: true, isLoading: false };
  }

  return { user: null, token: null, isAuthenticated: false, isLoading: false };
}

export { hashPassword };