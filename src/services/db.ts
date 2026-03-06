// ============================================
// MedGuard AI - localStorage Database Layer
// Simulates MongoDB operations in browser
// ============================================

import type {
  User, Medication, AdherenceLog, SMSLog, SyncQueueItem, Notification
} from '../types';

const KEYS = {
  USERS: 'medguard_users',
  MEDICATIONS: 'medguard_medications',
  CURRENT_USER: 'medguard_current_user',
  TOKEN: 'medguard_token',
  SYNC_QUEUE: 'medguard_sync_queue',
  SMS_LOGS: 'medguard_sms_logs',
  NOTIFICATIONS: 'medguard_notifications',
  THEME: 'medguard_theme',
} as const;

// ─── Generic helpers ──────────────────────────────────────────────────────────

function getItem<T>(key: string, defaultValue: T): T {
  try {
    const stored = localStorage.getItem(key);
    return stored ? (JSON.parse(stored) as T) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setItem<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

// ─── Users ────────────────────────────────────────────────────────────────────

export const getUsers = (): User[] => getItem<User[]>(KEYS.USERS, []);
export const saveUsers = (users: User[]): void => setItem(KEYS.USERS, users);

export const getUserById = (id: string): User | undefined =>
  getUsers().find((u) => u.id === id);

export const getUserByEmail = (email: string): User | undefined =>
  getUsers().find((u) => u.email.toLowerCase() === email.toLowerCase());

export const createUser = (user: User): User => {
  const users = getUsers();
  users.push(user);
  saveUsers(users);
  return user;
};

export const updateUser = (id: string, updates: Partial<User>): User | null => {
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) return null;
  users[idx] = { ...users[idx], ...updates };
  saveUsers(users);
  return users[idx];
};

export const getPatients = (): User[] => getUsers().filter((u) => u.role === 'patient');
export const getDoctors = (): User[] => getUsers().filter((u) => u.role === 'doctor');

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const getCurrentUser = (): User | null =>
  getItem<User | null>(KEYS.CURRENT_USER, null);

export const setCurrentUser = (user: User | null): void =>
  setItem(KEYS.CURRENT_USER, user);

export const getToken = (): string | null =>
  localStorage.getItem(KEYS.TOKEN);

export const setToken = (token: string | null): void => {
  if (token) {
    localStorage.setItem(KEYS.TOKEN, token);
  } else {
    localStorage.removeItem(KEYS.TOKEN);
  }
};

export const clearAuth = (): void => {
  localStorage.removeItem(KEYS.CURRENT_USER);
  localStorage.removeItem(KEYS.TOKEN);
};

// ─── Medications ──────────────────────────────────────────────────────────────

export const getMedications = (): Medication[] =>
  getItem<Medication[]>(KEYS.MEDICATIONS, []);

export const saveMedications = (meds: Medication[]): void =>
  setItem(KEYS.MEDICATIONS, meds);

export const getMedicationById = (id: string): Medication | undefined =>
  getMedications().find((m) => m.id === id);

export const getMedicationsByPatient = (patientId: string): Medication[] =>
  getMedications().filter((m) => m.patientId === patientId);

export const getMedicationsByDoctor = (doctorId: string): Medication[] =>
  getMedications().filter((m) => m.doctorId === doctorId);

export const createMedication = (med: Medication): Medication => {
  const meds = getMedications();
  meds.push(med);
  saveMedications(meds);
  return med;
};

export const updateMedication = (id: string, updates: Partial<Medication>): Medication | null => {
  const meds = getMedications();
  const idx = meds.findIndex((m) => m.id === id);
  if (idx === -1) return null;
  meds[idx] = { ...meds[idx], ...updates, updatedAt: new Date().toISOString() };
  saveMedications(meds);
  return meds[idx];
};

export const addAdherenceLog = (
  medicationId: string,
  log: AdherenceLog
): Medication | null => {
  const meds = getMedications();
  const idx = meds.findIndex((m) => m.id === medicationId);
  if (idx === -1) return null;
  meds[idx].adherenceLogs.push(log);
  meds[idx].updatedAt = new Date().toISOString();
  saveMedications(meds);
  return meds[idx];
};

// ─── Sync Queue ───────────────────────────────────────────────────────────────

export const getSyncQueue = (): SyncQueueItem[] =>
  getItem<SyncQueueItem[]>(KEYS.SYNC_QUEUE, []);

export const addToSyncQueue = (item: SyncQueueItem): void => {
  const queue = getSyncQueue();
  queue.push(item);
  setItem(KEYS.SYNC_QUEUE, queue);
};

export const removeFromSyncQueue = (id: string): void => {
  const queue = getSyncQueue().filter((i) => i.id !== id);
  setItem(KEYS.SYNC_QUEUE, queue);
};

export const clearSyncQueue = (): void => {
  setItem(KEYS.SYNC_QUEUE, []);
};

// ─── SMS Logs ─────────────────────────────────────────────────────────────────

export const getSMSLogs = (): SMSLog[] => getItem<SMSLog[]>(KEYS.SMS_LOGS, []);

export const addSMSLog = (log: SMSLog): void => {
  const logs = getSMSLogs();
  logs.unshift(log);
  setItem(KEYS.SMS_LOGS, logs.slice(0, 100)); // keep last 100
};

// ─── Notifications ────────────────────────────────────────────────────────────

export const getNotifications = (): Notification[] =>
  getItem<Notification[]>(KEYS.NOTIFICATIONS, []);

export const saveNotifications = (notifications: Notification[]): void =>
  setItem(KEYS.NOTIFICATIONS, notifications);

export const addNotification = (notification: Notification): void => {
  const notifications = getNotifications();
  notifications.unshift(notification);
  setItem(KEYS.NOTIFICATIONS, notifications.slice(0, 50));
};

export const markNotificationRead = (id: string): void => {
  const notifications = getNotifications();
  const idx = notifications.findIndex((n) => n.id === id);
  if (idx !== -1) {
    notifications[idx].read = true;
    setItem(KEYS.NOTIFICATIONS, notifications);
  }
};

// ─── Theme ────────────────────────────────────────────────────────────────────

export const getTheme = (): 'light' | 'dark' =>
  (localStorage.getItem(KEYS.THEME) as 'light' | 'dark') || 'dark';

export const setTheme = (theme: 'light' | 'dark'): void =>
  localStorage.setItem(KEYS.THEME, theme);

// ─── Database Seeding ─────────────────────────────────────────────────────────

export const isSeeded = (): boolean =>
  localStorage.getItem('medguard_seeded') === 'true';

export const markSeeded = (): void =>
  localStorage.setItem('medguard_seeded', 'true');

export const clearDatabase = (): void => {
  Object.values(KEYS).forEach((key) => localStorage.removeItem(key));
  localStorage.removeItem('medguard_seeded');
};