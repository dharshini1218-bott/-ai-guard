// ============================================
// MedGuard AI - TypeScript Type Definitions
// ============================================

export type UserRole = 'doctor' | 'patient';
export type RiskLevel = 'low' | 'medium' | 'high';
export type LogStatus = 'taken' | 'missed';
export type ScheduleTime = 'morning' | 'afternoon' | 'evening' | 'night' | 'custom';
export type EscalationType = 'auto' | 'manual';
export type ThemeMode = 'light' | 'dark';

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  // Feature 2 – Emergency contact (structured sub-object)
  emergencyContact?: {
    name: string;
    phone: string;
    relation: string;
  };
  // Legacy flat fields kept for backward compatibility
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  createdAt: string;
  avatar?: string;
  // Patient medical info
  age?: number;
  dateOfBirth?: string;
  sugarLevel?: string;
  bloodPressure?: string;
  weight?: string;
  height?: string;
  doctorNotes?: string;
  doctorId?: string; // which doctor manages this patient
  assignedDoctor?: string; // specific for feature 6 chat
}

export interface ScheduleItem {
  time: ScheduleTime;
  customTime?: string;
  label?: string;
}

export interface AdherenceLog {
  id: string;
  medicationId: string;
  date: string; // ISO date string
  status: LogStatus;
  schedule: string;
  synced: boolean;
}

export interface EscalationRecord {
  id: string;
  date: string;
  reason: string;
  type: EscalationType;
  resolvedAt?: string;
  notes?: string;
}

export interface Medication {
  id: string;
  medicineName: string;
  description?: string;
  dosage: string;
  schedule: ScheduleItem[];
  totalTablets: number;
  tabletsPerDay: number;
  patientId: string;
  doctorId: string;
  adherenceLogs: AdherenceLog[];
  riskScore: number;
  riskLevel: RiskLevel;
  isCritical: boolean;
  escalationHistory: EscalationRecord[];
  createdAt: string;
  updatedAt: string;
  notes?: string;
  color?: string;
}

export interface RiskCalculation {
  riskScore: number;
  riskLevel: RiskLevel;
  missedLast7Days: number;
  overallAdherence: number;
  missedStreakWeight: number;
  consecutiveMissed: number;
  totalDoses: number;
  takenDoses: number;
}

// Feature 6 – Chat Message
export interface ChatMessage {
  id: string;
  senderId: string;
  receiverId: string;
  message: string;
  senderRole: 'doctor' | 'patient';
  timestamp: string; // ISO string
  read?: boolean;
}

export interface RefillStatus {
  daysLeft: number;
  needsRefill: boolean;
  tabletsLeft: number;
  urgencyLevel: 'ok' | 'warning' | 'critical';
}


export interface SMSLog {
  id: string;
  to: string;
  message: string;
  timestamp: string;
  delivered: boolean;
  type: 'escalation' | 'reminder' | 'refill';
}

export interface SyncQueueItem {
  id: string;
  type: 'adherence_log' | 'medication_update';
  data: unknown;
  timestamp: string;
  attempts: number;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface DoctorStats {
  totalPatients: number;
  highRiskPatients: number;
  criticalPatients: number;
  totalMedications: number;
  avgAdherence: number;
  escalationsToday: number;
}

export interface PatientStats {
  totalMedications: number;
  takenToday: number;
  missedToday: number;
  adherencePercent: number;
  streak: number;
  criticalMedications: number;
}

export interface WeeklyAdherenceData {
  day: string;
  taken: number;
  missed: number;
  adherence: number;
}

export interface RiskTrendData {
  date: string;
  lowRisk: number;
  mediumRisk: number;
  highRisk: number;
}

export interface Notification {
  id: string;
  type: 'escalation' | 'refill' | 'reminder' | 'info';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  patientId?: string;
  medicationId?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignupData {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
}

export interface AddPatientData {
  name: string;
  email: string;
  password: string;
  age?: number;
  dateOfBirth?: string;
  sugarLevel?: string;
  bloodPressure?: string;
  weight?: string;
  height?: string;
  doctorNotes?: string;
  // Feature 2 – Emergency contact
  emergencyContact?: {
    name: string;
    phone: string;
    relation: string;
  };
  // Legacy
  emergencyContactName?: string;
  emergencyContactPhone?: string;
}

// AI Risk analysis result
export type AIRiskLevel = 'low' | 'medium' | 'high';

export interface AIHealthRisk {
  level: AIRiskLevel;
  adherence: number;
  recommendation: string;
  factors: string[];
  alertTriggered: boolean;
}

export interface AddMedicationData {
  medicineName: string;
  description?: string;
  dosage: string;
  schedule: ScheduleItem[];
  totalTablets: number;
  tabletsPerDay: number;
  patientId: string;
  notes?: string;
}

export interface AppContextType {
  medications: Medication[];
  users: User[];
  notifications: Notification[];
  smsLogs: SMSLog[];
  syncQueue: SyncQueueItem[];
  chatMessages: ChatMessage[];
  isOnline: boolean;
  theme: ThemeMode;
  addMedication: (data: AddMedicationData) => Medication;
  addPatient: (data: AddPatientData) => Promise<User>;
  updateMedication: (id: string, data: Partial<Medication>) => void;
  logAdherence: (medicationId: string, schedule: string, status: LogStatus) => void;
  triggerEscalation: (medicationId: string, reason: string, type: EscalationType) => void;
  dismissNotification: (id: string) => void;
  markNotificationRead: (id: string) => void;
  toggleTheme: () => void;
  refreshData: () => void;
  getPatientMedications: (patientId: string) => Medication[];
  getAllPatients: () => User[];
  getPatientById: (id: string) => User | undefined;
  // Feature 6 – Chat
  sendChatMessage: (receiverId: string, message: string, senderRole: 'doctor' | 'patient') => ChatMessage;
  getChatHistory: (otherUserId: string) => ChatMessage[];
}