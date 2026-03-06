// ============================================
// MedGuard AI - Database Seed Script
// Creates demo users and medications
// ============================================

import type { User, Medication, AdherenceLog } from '../types';
import {
  getUsers, saveUsers, getMedications, saveMedications,
  isSeeded, markSeeded
} from './db';
import { hashPassword } from './authService';

function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function daysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

function generateAdherenceLogs(
  medicationId: string,
  daysBack: number,
  adherenceRate: number = 0.8
): AdherenceLog[] {
  const logs: AdherenceLog[] = [];
  const schedules = ['morning', 'evening'];

  for (let i = daysBack; i >= 0; i--) {
    for (const schedule of schedules) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const taken = Math.random() < adherenceRate;

      logs.push({
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
        medicationId,
        date: date.toISOString(),
        status: taken ? 'taken' : 'missed',
        schedule,
        synced: true,
      });
    }
  }
  return logs;
}

export async function seedDatabase(): Promise<void> {
  if (isSeeded()) return;

  const doctorId = 'doctor_001';
  const patient1Id = 'patient_001';
  const patient2Id = 'patient_002';
  const patient3Id = 'patient_003';

  const [docPass, pat1Pass, pat2Pass, pat3Pass] = await Promise.all([
    hashPassword('Doctor123'),
    hashPassword('Patient123'),
    hashPassword('Patient456'),
    hashPassword('Patient789'),
  ]);

  const users: User[] = [
    {
      id: doctorId,
      name: 'Dr. Sarah Chen',
      email: 'doctor@medguard.ai',
      password: docPass,
      role: 'doctor',
      emergencyContactName: 'Dr. Med Admin',
      emergencyContactPhone: '+1-555-DOCTOR',
      createdAt: daysAgo(90),
    },
    {
      id: patient1Id,
      name: 'James Wilson',
      email: 'james@medguard.ai',
      password: pat1Pass,
      role: 'patient',
      emergencyContactName: 'Mary Wilson',
      emergencyContactPhone: '+1-555-0101',
      createdAt: daysAgo(60),
      age: 54,
      dateOfBirth: '1970-03-15',
      sugarLevel: '110 mg/dL',
      bloodPressure: '125/82 mmHg',
      weight: '78 kg',
      height: '175 cm',
      doctorNotes: 'Monitor blood pressure weekly. Avoid high sodium diet. Follow prescribed diabetic meal plan.',
    },
    {
      id: patient2Id,
      name: 'Emily Rodriguez',
      email: 'emily@medguard.ai',
      password: pat2Pass,
      role: 'patient',
      emergencyContactName: 'Carlos Rodriguez',
      emergencyContactPhone: '+1-555-0202',
      createdAt: daysAgo(45),
      age: 42,
      dateOfBirth: '1983-07-22',
      sugarLevel: '145 mg/dL',
      bloodPressure: '135/88 mmHg',
      weight: '65 kg',
      height: '162 cm',
      doctorNotes: 'Diabetic patient – monitor glucose daily. Strict low-carb diet recommended. Check HbA1c every 3 months.',
    },
    {
      id: patient3Id,
      name: 'Robert Kim',
      email: 'robert@medguard.ai',
      password: pat3Pass,
      role: 'patient',
      emergencyContactName: 'Lisa Kim',
      emergencyContactPhone: '+1-555-0303',
      createdAt: daysAgo(30),
      age: 38,
      dateOfBirth: '1987-11-08',
      sugarLevel: '98 mg/dL',
      bloodPressure: '115/75 mmHg',
      weight: '82 kg',
      height: '180 cm',
      doctorNotes: 'Generally healthy. Continue current regimen. Annual check-up recommended.',
    },
  ];

  saveUsers(users);

  const med1Id = generateId('med');
  const med2Id = generateId('med');
  const med3Id = generateId('med');
  const med4Id = generateId('med');
  const med5Id = generateId('med');
  const med6Id = generateId('med');

  const med1Logs = generateAdherenceLogs(med1Id, 30, 0.88);
  const med2Logs = generateAdherenceLogs(med2Id, 30, 0.35); // low adherence → escalation
  const med3Logs = generateAdherenceLogs(med3Id, 30, 0.60);
  const med4Logs = generateAdherenceLogs(med4Id, 30, 0.92);
  const med5Logs = generateAdherenceLogs(med5Id, 30, 0.30); // very low
  const med6Logs = generateAdherenceLogs(med6Id, 30, 0.75);

  // Force 3 consecutive missed for med2 (escalation trigger)
  for (let i = 0; i < 6; i++) {
    if (med2Logs[med2Logs.length - 1 - i]) {
      med2Logs[med2Logs.length - 1 - i].status = 'missed';
    }
  }

  const medications: Medication[] = [
    {
      id: med1Id,
      medicineName: 'Metformin 500mg',
      dosage: '500mg twice daily',
      schedule: [
        { time: 'morning', label: '8:00 AM' },
        { time: 'evening', label: '8:00 PM' },
      ],
      totalTablets: 60,
      tabletsPerDay: 2,
      patientId: patient1Id,
      doctorId,
      adherenceLogs: med1Logs,
      riskScore: 22.5,
      riskLevel: 'low',
      isCritical: false,
      escalationHistory: [],
      createdAt: daysAgo(30),
      updatedAt: daysAgo(0),
      color: '#06b6d4',
    },
    {
      id: med2Id,
      medicineName: 'Lisinopril 10mg',
      dosage: '10mg daily',
      schedule: [{ time: 'morning', label: '9:00 AM' }],
      totalTablets: 30,
      tabletsPerDay: 1,
      patientId: patient2Id,
      doctorId,
      adherenceLogs: med2Logs,
      riskScore: 78.2,
      riskLevel: 'high',
      isCritical: true,
      escalationHistory: [
        {
          id: 'esc_001',
          date: daysAgo(2),
          reason: 'Adherence dropped below 40% (current: 35%)',
          type: 'auto',
        },
      ],
      createdAt: daysAgo(45),
      updatedAt: daysAgo(0),
      color: '#ef4444',
    },
    {
      id: med3Id,
      medicineName: 'Atorvastatin 20mg',
      dosage: '20mg at bedtime',
      schedule: [{ time: 'night', label: '10:00 PM' }],
      totalTablets: 30,
      tabletsPerDay: 1,
      patientId: patient2Id,
      doctorId,
      adherenceLogs: med3Logs,
      riskScore: 45.0,
      riskLevel: 'medium',
      isCritical: false,
      escalationHistory: [],
      createdAt: daysAgo(20),
      updatedAt: daysAgo(0),
      color: '#f59e0b',
    },
    {
      id: med4Id,
      medicineName: 'Amlodipine 5mg',
      dosage: '5mg daily',
      schedule: [{ time: 'morning', label: '7:00 AM' }],
      totalTablets: 30,
      tabletsPerDay: 1,
      patientId: patient3Id,
      doctorId,
      adherenceLogs: med4Logs,
      riskScore: 12.0,
      riskLevel: 'low',
      isCritical: false,
      escalationHistory: [],
      createdAt: daysAgo(15),
      updatedAt: daysAgo(0),
      color: '#8b5cf6',
    },
    {
      id: med5Id,
      medicineName: 'Warfarin 2.5mg',
      dosage: '2.5mg daily (critical)',
      schedule: [{ time: 'evening', label: '6:00 PM' }],
      totalTablets: 7,
      tabletsPerDay: 1,
      patientId: patient1Id,
      doctorId,
      adherenceLogs: med5Logs,
      riskScore: 82.0,
      riskLevel: 'high',
      isCritical: true,
      escalationHistory: [
        {
          id: 'esc_002',
          date: daysAgo(1),
          reason: '4 consecutive missed doses detected',
          type: 'auto',
        },
      ],
      createdAt: daysAgo(10),
      updatedAt: daysAgo(0),
      color: '#ec4899',
    },
    {
      id: med6Id,
      medicineName: 'Vitamin D3 1000IU',
      dosage: '1000IU daily',
      schedule: [{ time: 'morning', label: '8:00 AM' }],
      totalTablets: 90,
      tabletsPerDay: 1,
      patientId: patient3Id,
      doctorId,
      adherenceLogs: med6Logs,
      riskScore: 28.5,
      riskLevel: 'low',
      isCritical: false,
      escalationHistory: [],
      createdAt: daysAgo(30),
      updatedAt: daysAgo(0),
      color: '#10b981',
    },
  ];

  saveMedications(medications);
  markSeeded();

  console.log('[MedGuard] Database seeded successfully');
  console.log('[MedGuard] Demo Accounts:');
  console.log('  Doctor: doctor@medguard.ai / Doctor123');
  console.log('  Patient: james@medguard.ai / Patient123');
  console.log('  Patient: emily@medguard.ai / Patient456');
  console.log('  Patient: robert@medguard.ai / Patient789');
}