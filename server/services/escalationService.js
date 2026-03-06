/**
 * MedGuard AI – Database Seed Script
 *
 * Creates demo users and sample medication data.
 *
 * Run: cd server && node scripts/seed.js
 *
 * Demo Accounts:
 *   Doctor:  doctor@medguard.ai / Doctor123
 *   Patient: james@medguard.ai  / Patient123
 *   Patient: sarah@medguard.ai  / Patient123
 */

require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const User = require('../models/User');
const Medication = require('../models/Medication');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/medguard_ai';

// ── Helper: generate adherence logs for past N days ────────────────────────────
const generateLogs = (days, takenRate = 0.8) => {
  const logs = [];
  for (let i = days; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const status = Math.random() < takenRate ? 'taken' : 'missed';
    logs.push({ date, status, syncedAt: new Date() });
  }
  return logs;
};

const seed = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Medication.deleteMany({});
    console.log('🗑  Cleared existing data');

    // ── Create Users ────────────────────────────────────────────────────────────
    const doctor = await User.create({
      name: 'Dr. Emily Carter',
      email: 'doctor@medguard.ai',
      password: 'Doctor123',
      role: 'doctor',
      emergencyContactName: 'Hospital Admin',
      emergencyContactPhone: '+1-555-0100',
    });

    const patient1 = await User.create({
      name: 'James Wilson',
      email: 'james@medguard.ai',
      password: 'Patient123',
      role: 'patient',
      emergencyContactName: 'Mary Wilson',
      emergencyContactPhone: '+1-555-0201',
    });

    const patient2 = await User.create({
      name: 'Sarah Johnson',
      email: 'sarah@medguard.ai',
      password: 'Patient123',
      role: 'patient',
      emergencyContactName: 'Robert Johnson',
      emergencyContactPhone: '+1-555-0202',
    });

    const patient3 = await User.create({
      name: 'Michael Chen',
      email: 'michael@medguard.ai',
      password: 'Patient123',
      role: 'patient',
      emergencyContactName: 'Lisa Chen',
      emergencyContactPhone: '+1-555-0203',
    });

    console.log(`👤 Created ${4} users (1 doctor, 3 patients)`);

    // ── Create Medications ──────────────────────────────────────────────────────
    const medications = [
      // James – Good adherence (low risk)
      {
        medicineName: 'Metformin 500mg',
        dosage: '500mg twice daily with food',
        schedule: [{ time: 'morning', label: '8:00 AM' }, { time: 'evening', label: '6:00 PM' }],
        totalTablets: 60,
        tabletsRemaining: 46,
        tabletsPerDay: 2,
        patient: patient1._id,
        doctor: doctor._id,
        adherenceLogs: generateLogs(14, 0.90),
        notes: 'Type 2 Diabetes management',
      },
      // James – Medium risk
      {
        medicineName: 'Lisinopril 10mg',
        dosage: '10mg once daily in the morning',
        schedule: [{ time: 'morning', label: '8:00 AM' }],
        totalTablets: 30,
        tabletsRemaining: 8,
        tabletsPerDay: 1,
        patient: patient1._id,
        doctor: doctor._id,
        adherenceLogs: generateLogs(22, 0.65),
        notes: 'Hypertension control',
      },
      // Sarah – Poor adherence (high risk, should escalate)
      {
        medicineName: 'Atorvastatin 20mg',
        dosage: '20mg once daily at night',
        schedule: [{ time: 'night', label: '10:00 PM' }],
        totalTablets: 30,
        tabletsRemaining: 3,
        tabletsPerDay: 1,
        patient: patient2._id,
        doctor: doctor._id,
        adherenceLogs: [
          ...generateLogs(10, 0.50),
          { date: new Date(Date.now() - 3 * 86400000), status: 'missed', syncedAt: new Date() },
          { date: new Date(Date.now() - 2 * 86400000), status: 'missed', syncedAt: new Date() },
          { date: new Date(Date.now() - 1 * 86400000), status: 'missed', syncedAt: new Date() },
        ],
        isCritical: true,
        notes: 'Cholesterol management – monitor closely',
      },
      // Sarah – Moderate
      {
        medicineName: 'Aspirin 81mg',
        dosage: '81mg once daily with food',
        schedule: [{ time: 'morning', label: '9:00 AM' }],
        totalTablets: 100,
        tabletsRemaining: 72,
        tabletsPerDay: 1,
        patient: patient2._id,
        doctor: doctor._id,
        adherenceLogs: generateLogs(28, 0.72),
        notes: 'Cardiovascular prevention',
      },
      // Michael – Very poor adherence
      {
        medicineName: 'Amlodipine 5mg',
        dosage: '5mg once daily',
        schedule: [{ time: 'morning', label: '7:00 AM' }],
        totalTablets: 30,
        tabletsRemaining: 2,
        tabletsPerDay: 1,
        patient: patient3._id,
        doctor: doctor._id,
        adherenceLogs: generateLogs(30, 0.35),
        isCritical: true,
        notes: 'Calcium channel blocker for hypertension',
      },
      // Michael – Good
      {
        medicineName: 'Omeprazole 20mg',
        dosage: '20mg before breakfast',
        schedule: [{ time: 'morning', label: '7:30 AM' }],
        totalTablets: 30,
        tabletsRemaining: 22,
        tabletsPerDay: 1,
        patient: patient3._id,
        doctor: doctor._id,
        adherenceLogs: generateLogs(8, 0.88),
        notes: 'GERD management',
      },
    ];

    for (const medData of medications) {
      // Calculate risk score
      const { computeRisk } = require('../services/riskService');
      const { riskScore, riskLevel } = computeRisk(medData.adherenceLogs);

      await Medication.create({
        ...medData,
        riskScore,
        riskLevel,
        lastRiskCalculatedAt: new Date(),
        escalationHistory: medData.isCritical
          ? [{
            triggeredAt: new Date(Date.now() - 2 * 86400000),
            reason: 'consecutive_missed',
            details: '3 consecutive missed doses',
            smsSent: true,
          }]
          : [],
      });
    }

    console.log(`💊 Created ${medications.length} medications`);
    console.log('\n✅ Seed complete!\n');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('Demo Accounts:');
    console.log('  Doctor:  doctor@medguard.ai / Doctor123');
    console.log('  Patient: james@medguard.ai  / Patient123');
    console.log('  Patient: sarah@medguard.ai  / Patient123');
    console.log('  Patient: michael@medguard.ai / Patient123');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error.message);
    process.exit(1);
  }
};

// Only run seed when this file is executed directly (e.g. `node escalationService.js`)
// NOT when required as a module by other files like medicationController.js
if (require.main === module) {
  seed();
}