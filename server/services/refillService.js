/**
 * MedGuard AI – Refill Service
 *
 * Calculates days remaining based on tablet count and daily usage.
 * Triggers alerts when supply drops below 3 days.
 */

const Medication = require('../models/Medication');
const { sendRefillAlert } = require('./smsService');

/**
 * Calculate refill status for a medication object.
 *
 * @param {object} medication - Medication document (with tabletsRemaining and tabletsPerDay)
 * @returns {{ daysLeft: number, needsRefill: boolean, status: string }}
 */
const calculateRefillStatus = (medication) => {
  const { tabletsRemaining, tabletsPerDay, totalTablets } = medication;

  const remaining = tabletsRemaining ?? totalTablets;
  const perDay = tabletsPerDay || 1;
  const daysLeft = Math.floor(remaining / perDay);

  let status;
  let needsRefill = false;

  if (daysLeft <= 0) {
    status = 'out_of_stock';
    needsRefill = true;
  } else if (daysLeft <= 3) {
    status = 'critical';
    needsRefill = true;
  } else if (daysLeft <= 7) {
    status = 'low';
    needsRefill = false;
  } else {
    status = 'adequate';
    needsRefill = false;
  }

  const percentage = totalTablets > 0 ? Math.round((remaining / totalTablets) * 100) : 0;

  return { daysLeft, needsRefill, status, percentage, tabletsRemaining: remaining };
};

/**
 * Deduct tablets when a dose is marked as taken.
 * Also checks and sends refill alert if needed.
 *
 * @param {string} medicationId
 * @param {number} tabletsToDeduct - Default 1 (one dose)
 */
const deductDoseAndCheckRefill = async (medicationId, tabletsToDeduct = 1) => {
  const medication = await Medication.findById(medicationId).populate(
    'patient',
    'name emergencyContactPhone'
  );

  if (!medication) return null;

  const newRemaining = Math.max((medication.tabletsRemaining ?? medication.totalTablets) - tabletsToDeduct, 0);

  await Medication.findByIdAndUpdate(medicationId, {
    tabletsRemaining: newRemaining,
  });

  // Check if refill alert needed
  const refillStatus = calculateRefillStatus({ ...medication.toObject(), tabletsRemaining: newRemaining });

  if (refillStatus.needsRefill && !medication.refillAlertSent) {
    // Mark alert sent to avoid repeat alerts
    await Medication.findByIdAndUpdate(medicationId, { refillAlertSent: true });

    // Send SMS refill alert
    if (medication.patient?.emergencyContactPhone) {
      await sendRefillAlert({
        patientName: medication.patient.name,
        patientPhone: medication.patient.emergencyContactPhone,
        medicationName: medication.medicineName,
        daysLeft: refillStatus.daysLeft,
      });
    }

    console.log(`💊 [REFILL ALERT] ${medication.medicineName} for patient ${medication.patient.name}: ${refillStatus.daysLeft} days left`);
  }

  return { refillStatus, tabletsRemaining: newRemaining };
};

module.exports = { calculateRefillStatus, deductDoseAndCheckRefill };