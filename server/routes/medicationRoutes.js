const express = require('express');
const { body } = require('express-validator');
const {
  getMedications,
  getMedicationById,
  createMedication,
  updateMedication,
  logAdherence,
  syncOfflineLogs,
  triggerManualEscalation,
  clearEscalation,
  getSmslogs,
  getAnalytics,
} = require('../controllers/medicationController');
const { authenticate } = require('../middleware/auth');
const { doctorOnly } = require('../middleware/role');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// ── Analytics & SMS logs (Doctor only) ────────────────────────────────────────
router.get('/analytics', doctorOnly, getAnalytics);
router.get('/sms-logs', doctorOnly, getSmslogs);

// ── CRUD ───────────────────────────────────────────────────────────────────────
router.get('/', getMedications);
router.get('/:id', getMedicationById);

router.post(
  '/',
  doctorOnly,
  [
    body('medicineName').trim().notEmpty().withMessage('Medicine name is required'),
    body('dosage').trim().notEmpty().withMessage('Dosage is required'),
    body('schedule').isArray({ min: 1 }).withMessage('At least one schedule item is required'),
    body('totalTablets').isInt({ min: 1 }).withMessage('Total tablets must be a positive integer'),
    body('tabletsPerDay').isInt({ min: 1 }).withMessage('Tablets per day must be a positive integer'),
    body('patientId').notEmpty().withMessage('Patient ID is required'),
  ],
  createMedication
);

router.put('/:id', doctorOnly, updateMedication);

// ── Adherence Logging (Patient) ────────────────────────────────────────────────
router.post('/:id/log', logAdherence);
router.post('/:id/sync-logs', syncOfflineLogs);

// ── Escalation Management (Doctor) ────────────────────────────────────────────
router.post('/:id/escalate', doctorOnly, triggerManualEscalation);
router.post('/:id/resolve-escalation', doctorOnly, clearEscalation);

module.exports = router;