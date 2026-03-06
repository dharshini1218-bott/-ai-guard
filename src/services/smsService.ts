// ============================================
// MedGuard AI - SMS Simulation Service
// Abstracted service layer for SMS notifications
// ============================================

import type { SMSLog, User, Medication } from '../types';
import { addSMSLog } from './db';

let smsIdCounter = 1;

function generateSMSId(): string {
  return `sms_${Date.now()}_${smsIdCounter++}`;
}

// Simulated SMS send with console + storage log
function sendSMS(to: string, message: string, type: SMSLog['type']): SMSLog {
  const log: SMSLog = {
    id: generateSMSId(),
    to,
    message,
    timestamp: new Date().toISOString(),
    delivered: true,
    type,
  };

  // Simulate network delay & delivery
  setTimeout(() => {
    console.log(`[MedGuard SMS Service] ✉️ SMS Delivered`);
    console.log(`  TO: ${to}`);
    console.log(`  MSG: ${message}`);
    console.log(`  TYPE: ${type.toUpperCase()}`);
    console.log(`  TIME: ${new Date().toLocaleString()}`);
  }, 500);

  addSMSLog(log);
  return log;
}

// ─── SMS Templates ────────────────────────────────────────────────────────────

export function sendEscalationSMS(
  patient: User,
  medication: Medication,
  reason: string
): SMSLog {
  const phone = patient.emergencyContactPhone || '+1-000-000-0000';
  const message =
    `🚨 MEDGUARD ALERT: ${patient.name} has a medication emergency. ` +
    `Medicine: ${medication.medicineName} (${medication.dosage}). ` +
    `Reason: ${reason}. ` +
    `Please contact them immediately or call 911 if needed.`;

  return sendSMS(phone, message, 'escalation');
}

export function sendRefillReminderSMS(
  patient: User,
  medication: Medication,
  daysLeft: number
): SMSLog {
  const phone = patient.emergencyContactPhone || patient.email;
  const message =
    `💊 MedGuard Refill Alert: Your ${medication.medicineName} has ` +
    `${daysLeft} day(s) of supply remaining. Please refill soon.`;

  return sendSMS(phone, message, 'refill');
}

export function sendMedicationReminderSMS(
  patient: User,
  medication: Medication,
  scheduleTime: string
): SMSLog {
  const phone = patient.emergencyContactPhone || patient.email;
  const message =
    `⏰ MedGuard Reminder: Time to take your ${scheduleTime} dose of ` +
    `${medication.medicineName} (${medication.dosage}). Stay on track!`;

  return sendSMS(phone, message, 'reminder');
}

export function sendDoctorEscalationNotificationSMS(
  doctor: User,
  patient: User,
  medication: Medication,
  reason: string
): SMSLog {
  const phone = doctor.emergencyContactPhone || doctor.email;
  const message =
    `🏥 MedGuard Doctor Alert: Your patient ${patient.name} ` +
    `requires attention. ${medication.medicineName}: ${reason}. ` +
    `Please review their case in MedGuard AI.`;

  return sendSMS(phone, message, 'escalation');
}