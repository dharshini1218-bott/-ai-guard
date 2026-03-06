import React, {
  createContext, useContext, useState, useEffect, useCallback
} from 'react';
import type {
  Medication, User, Notification, SMSLog, SyncQueueItem,
  AddMedicationData, AddPatientData, LogStatus, EscalationType, AppContextType, ThemeMode,
  ChatMessage
} from '../types';
import * as db from '../services/db';
import { calculateRisk } from '../services/riskService';
import { triggerEscalation, computeAndStoreRisk, runEscalationCheck } from '../services/escalationService';
import { checkRefillAlerts } from '../services/refillService';
import { setupSyncListeners, queueAdherenceLog } from '../services/syncService';
import { seedDatabase } from '../services/seedService';
import { hashPassword } from '../services/authService';
import * as chatService from '../services/chatService'; // Feature 6 – Chat

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [medications, setMedications] = useState<Medication[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [smsLogs, setSmsLogs] = useState<SMSLog[]>([]);
  const [syncQueue, setSyncQueue] = useState<SyncQueueItem[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(chatService.getAllMessages());
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [theme, setTheme] = useState<ThemeMode>(db.getTheme());

  const refreshData = useCallback(() => {
    setMedications(db.getMedications());
    setUsers(db.getUsers());
    setNotifications(db.getNotifications());
    setSmsLogs(db.getSMSLogs());
    setSyncQueue(db.getSyncQueue());
  }, []);

  // Initialize
  useEffect(() => {
    seedDatabase().then(() => {
      refreshData();

      // Run initial risk & escalation check
      const meds = db.getMedications();
      meds.forEach((m) => computeAndStoreRisk(m));
      runEscalationCheck(db.getMedications());
      checkRefillAlerts(db.getMedications());
      refreshData();
    });

    const onlineHandler = () => setIsOnline(true);
    const offlineHandler = () => setIsOnline(false);
    window.addEventListener('online', onlineHandler);
    window.addEventListener('offline', offlineHandler);

    const cleanupSync = setupSyncListeners(() => refreshData());

    return () => {
      window.removeEventListener('online', onlineHandler);
      window.removeEventListener('offline', offlineHandler);
      cleanupSync();
    };
  }, [refreshData]);

  // Apply theme
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    db.setTheme(theme);
  }, [theme]);

  const addPatient = useCallback(async (data: AddPatientData): Promise<User> => {
    const existing = db.getUserByEmail(data.email);
    if (existing) throw new Error('A patient with this email already exists');

    const hashedPass = await hashPassword(data.password);
    const newUser: User = {
      id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      name: data.name,
      email: data.email,
      password: hashedPass,
      role: 'patient',
      age: data.age,
      dateOfBirth: data.dateOfBirth,
      sugarLevel: data.sugarLevel,
      bloodPressure: data.bloodPressure,
      weight: data.weight,
      height: data.height,
      doctorNotes: data.doctorNotes,
      // Feature 2 – Store emergency contact (both structured and flat formats)
      emergencyContact: data.emergencyContact,
      emergencyContactName: data.emergencyContact?.name || data.emergencyContactName,
      emergencyContactPhone: data.emergencyContact?.phone || data.emergencyContactPhone,
      createdAt: new Date().toISOString(),
    };
    db.createUser(newUser);
    refreshData();
    return newUser;
  }, [refreshData]);

  const addMedication = useCallback((data: AddMedicationData): Medication => {
    const newMed: Medication = {
      id: `med_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      medicineName: data.medicineName,
      description: data.description,
      dosage: data.dosage,
      schedule: data.schedule,
      totalTablets: data.totalTablets,
      tabletsPerDay: data.tabletsPerDay,
      patientId: data.patientId,
      doctorId: '', // set by context caller
      adherenceLogs: [],
      riskScore: 0,
      riskLevel: 'low',
      isCritical: false,
      escalationHistory: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      notes: data.notes,
      color: `hsl(${Math.floor(Math.random() * 360)}, 70%, 60%)`,
    };
    db.createMedication(newMed);
    refreshData();
    return newMed;
  }, [refreshData]);

  const updateMedication = useCallback((id: string, updates: Partial<Medication>) => {
    db.updateMedication(id, updates);
    refreshData();
  }, [refreshData]);

  const logAdherence = useCallback((medicationId: string, schedule: string, status: LogStatus) => {
    const logEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      medicationId,
      date: new Date().toISOString(),
      status,
      schedule,
      synced: navigator.onLine,
    };

    if (!navigator.onLine) {
      queueAdherenceLog(medicationId, logEntry);
    }

    db.addAdherenceLog(medicationId, logEntry);

    // Recalculate risk
    const updatedMed = db.getMedicationById(medicationId);
    if (updatedMed) {
      const risk = calculateRisk(updatedMed);
      db.updateMedication(medicationId, {
        riskScore: risk.riskScore,
        riskLevel: risk.riskLevel,
      });
      // Check escalation
      const finalMed = db.getMedicationById(medicationId);
      if (finalMed) runEscalationCheck([finalMed]);

      // Compute overall patient adherence for high-risk alert (< 70%)
      const patientId = updatedMed.patientId;
      const patientMeds = db.getMedicationsByPatient(patientId);
      const allLogs = patientMeds.flatMap((m) => m.adherenceLogs);
      const takenCount = allLogs.filter((l) => l.status === 'taken').length;
      const overallAdherence = allLogs.length > 0 ? (takenCount / allLogs.length) * 100 : 100;

      if (overallAdherence < 70 && allLogs.length >= 2) {
        const patient = db.getUserById(patientId);
        const patientName = patient?.name || 'A patient';
        const adherencePct = Math.round(overallAdherence);

        // Notify doctor
        const doctorNotifId = `notif_doc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        db.addNotification({
          id: doctorNotifId,
          type: 'escalation',
          title: `⚠️ High-Risk Patient: ${patientName}`,
          message: `${patientName}'s medication adherence is ${adherencePct}% — below the 70% threshold. Immediate review recommended.`,
          timestamp: new Date().toISOString(),
          read: false,
          patientId,
        });

        // Notify patient
        const patientNotifId = `notif_pat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        db.addNotification({
          id: patientNotifId,
          type: 'reminder',
          title: '⚠️ Low Adherence Warning',
          message: `Your medication adherence is ${adherencePct}%. Please take your medications as prescribed to stay healthy.`,
          timestamp: new Date().toISOString(),
          read: false,
          patientId,
        });
      }
    }

    refreshData();
  }, [refreshData]);

  const triggerManualEscalation = useCallback((
    medicationId: string,
    reason: string,
    type: EscalationType
  ) => {
    const med = db.getMedicationById(medicationId);
    if (med) {
      triggerEscalation(med, reason, type);
      refreshData();
    }
  }, [refreshData]);

  const dismissNotification = useCallback((id: string) => {
    const notifs = db.getNotifications().filter((n) => n.id !== id);
    db.saveNotifications(notifs);
    refreshData();
  }, [refreshData]);

  const markNotificationReadFn = useCallback((id: string) => {
    db.markNotificationRead(id);
    refreshData();
  }, [refreshData]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const getPatientMedications = useCallback((patientId: string): Medication[] => {
    return medications.filter((m) => m.patientId === patientId);
  }, [medications]);

  const getAllPatients = useCallback((): User[] => {
    return users.filter((u) => u.role === 'patient');
  }, [users]);

  const getPatientById = useCallback((id: string): User | undefined => {
    return users.find((u) => u.id === id);
  }, [users]);

  // Feature 6 – Send a chat message
  const sendChatMessage = useCallback((
    receiverId: string,
    message: string,
    senderRole: 'doctor' | 'patient'
  ): ChatMessage => {
    const { currentUser } = (() => {
      // Get current user ID from localStorage (set by AuthContext)
      const raw = localStorage.getItem('medguard_auth');
      if (!raw) throw new Error('Not authenticated');
      const auth = JSON.parse(raw) as { userId: string };
      return { currentUser: { id: auth.userId } };
    })();
    const msg = chatService.sendMessage(currentUser.id, receiverId, message, senderRole);
    setChatMessages(chatService.getAllMessages()); // refresh state
    return msg;
  }, []);

  // Feature 6 – Get chat history between current user and another
  const getChatHistoryFn = useCallback((otherUserId: string): ChatMessage[] => {
    const raw = localStorage.getItem('medguard_auth');
    if (!raw) return [];
    const auth = JSON.parse(raw) as { userId: string };
    return chatService.getChatHistory(auth.userId, otherUserId);
  }, []);

  const value: AppContextType = {
    medications,
    users,
    notifications,
    smsLogs,
    syncQueue,
    chatMessages,
    isOnline,
    theme,
    addMedication,
    addPatient,
    updateMedication,
    logAdherence,
    triggerEscalation: triggerManualEscalation,
    dismissNotification,
    markNotificationRead: markNotificationReadFn,
    toggleTheme,
    refreshData,
    getPatientMedications,
    getAllPatients,
    getPatientById,
    // Feature 6 – Chat
    sendChatMessage,
    getChatHistory: getChatHistoryFn,
  };


  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextType {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}