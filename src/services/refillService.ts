// ============================================
// MedGuard AI - Refill Service
// daysLeft = totalTablets / tabletsPerDay
// ============================================

import type { Medication, RefillStatus } from '../types';
import { sendRefillReminderSMS } from './smsService';
import { addNotification, getUserById } from './db';

export function calculateRefillStatus(medication: Medication): RefillStatus {
  const takenCount = medication.adherenceLogs.filter(
    (l) => l.status === 'taken'
  ).length;
  const tabletsLeft = Math.max(medication.totalTablets - takenCount, 0);
  const daysLeft =
    medication.tabletsPerDay > 0
      ? Math.floor(tabletsLeft / medication.tabletsPerDay)
      : 999;

  let urgencyLevel: RefillStatus['urgencyLevel'] = 'ok';
  let needsRefill = false;

  if (daysLeft <= 0) {
    urgencyLevel = 'critical';
    needsRefill = true;
  } else if (daysLeft <= 3) {
    urgencyLevel = 'warning';
    needsRefill = true;
  } else if (daysLeft <= 7) {
    urgencyLevel = 'warning';
    needsRefill = false;
  }

  return { daysLeft, needsRefill, tabletsLeft, urgencyLevel };
}

export function checkRefillAlerts(medications: Medication[]): void {
  medications.forEach((med) => {
    const { daysLeft, needsRefill } = calculateRefillStatus(med);

    if (needsRefill) {
      const patient = getUserById(med.patientId);
      if (patient) {
        sendRefillReminderSMS(patient, med, daysLeft);
        addNotification({
          id: `refill_${med.id}_${Date.now()}`,
          type: 'refill',
          title: `💊 Refill Alert: ${med.medicineName}`,
          message: `Only ${daysLeft} day(s) of supply left for ${patient.name}`,
          timestamp: new Date().toISOString(),
          read: false,
          patientId: med.patientId,
          medicationId: med.id,
        });
      }
    }
  });
}

export function getRefillUrgencyColor(urgency: RefillStatus['urgencyLevel']): string {
  switch (urgency) {
    case 'critical': return 'text-red-400 bg-red-500/10 border-red-500/30';
    case 'warning': return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30';
    case 'ok': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
  }
}