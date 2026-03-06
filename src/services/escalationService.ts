// ============================================
// MedGuard AI - Escalation Service
// Handles critical patient escalations
// ============================================

import type { Medication, User, EscalationRecord } from '../types';
import { updateMedication, addNotification, getUserById } from './db';
import { calculateRisk, shouldEscalate } from './riskService';
import {
  sendEscalationSMS,
  sendDoctorEscalationNotificationSMS,
} from './smsService';

let escalationIdCounter = 1;

function generateId(): string {
  return `esc_${Date.now()}_${escalationIdCounter++}`;
}

export function triggerEscalation(
  medication: Medication,
  reason: string,
  type: 'auto' | 'manual' = 'auto'
): Medication | null {
  const patient = getUserById(medication.patientId);
  const doctor = getUserById(medication.doctorId);

  const escalationRecord: EscalationRecord = {
    id: generateId(),
    date: new Date().toISOString(),
    reason,
    type,
  };

  const updated = updateMedication(medication.id, {
    isCritical: true,
    escalationHistory: [...medication.escalationHistory, escalationRecord],
  });

  // Send SMS to emergency contact
  if (patient) {
    sendEscalationSMS(patient, medication, reason);

    addNotification({
      id: `notif_${Date.now()}`,
      type: 'escalation',
      title: `🚨 Patient Escalated: ${patient.name}`,
      message: `${medication.medicineName} - ${reason}`,
      timestamp: new Date().toISOString(),
      read: false,
      patientId: medication.patientId,
      medicationId: medication.id,
    });
  }

  // Notify doctor
  if (doctor && patient) {
    sendDoctorEscalationNotificationSMS(doctor, patient, medication, reason);
  }

  return updated;
}

export function checkAndAutoEscalate(medication: Medication): boolean {
  if (medication.isCritical) return false; // already escalated

  const { should, reason } = shouldEscalate(medication);
  if (should) {
    triggerEscalation(medication, reason, 'auto');
    return true;
  }
  return false;
}

export function resolveEscalation(medicationId: string): Medication | null {
  return updateMedication(medicationId, { isCritical: false });
}

export function runEscalationCheck(medications: Medication[]): number {
  let escalated = 0;
  medications.forEach((med) => {
    if (checkAndAutoEscalate(med)) escalated++;
  });
  return escalated;
}

export function computeAndStoreRisk(medication: Medication): Medication | null {
  const riskCalc = calculateRisk(medication);
  return updateMedication(medication.id, {
    riskScore: riskCalc.riskScore,
    riskLevel: riskCalc.riskLevel,
  });
}