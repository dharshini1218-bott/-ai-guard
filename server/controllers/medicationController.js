const { validationResult } = require('express-validator');
const Medication = require('../models/Medication');
const { computeRisk } = require('../services/riskService');
const { checkAndEscalate, manualEscalation, resolveEscalation } = require('../services/escalationService');
const { deductDoseAndCheckRefill, calculateRefillStatus } = require('../services/refillService');
const { getSMSLogs } = require('../services/smsService');

/**
 * GET /api/medications
 * Doctor: all medications they manage.
 * Patient: their own medications.
 */
const getMedications = async (req, res, next) => {
  try {
    let query = {};

    if (req.user.role === 'doctor') {
      query.doctor = req.userId;
    } else {
      query.patient = req.userId;
    }

    const medications = await Medication.find(query)
      .populate('patient', 'name email emergencyContactName emergencyContactPhone')
      .populate('doctor', 'name email')
      .sort({ createdAt: -1 })
      .lean({ virtuals: true });

    // Enrich with refill status
    const enriched = medications.map((med) => ({
      ...med,
      refillStatus: calculateRefillStatus(med),
    }));

    res.json({ success: true, data: { medications: enriched } });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/medications/:id
 * Get specific medication.
 */
const getMedicationById = async (req, res, next) => {
  try {
    const medication = await Medication.findById(req.params.id)
      .populate('patient', 'name email emergencyContactName emergencyContactPhone')
      .populate('doctor', 'name email')
      .lean({ virtuals: true });

    if (!medication) {
      return res.status(404).json({ success: false, message: 'Medication not found.' });
    }

    // Access control: doctor can see their medications, patient can see their own
    if (req.user.role === 'patient' && medication.patient._id.toString() !== req.userId.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    res.json({
      success: true,
      data: {
        medication: {
          ...medication,
          refillStatus: calculateRefillStatus(medication),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/medications
 * Doctor: Add a new medication for a patient.
 */
const createMedication = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { medicineName, dosage, schedule, totalTablets, tabletsPerDay, patientId, notes, startDate, endDate } = req.body;

    const medication = await Medication.create({
      medicineName,
      dosage,
      schedule,
      totalTablets,
      tabletsRemaining: totalTablets,
      tabletsPerDay,
      patient: patientId,
      doctor: req.userId,
      notes,
      startDate: startDate || new Date(),
      endDate: endDate || undefined,
    });

    const populated = await Medication.findById(medication._id)
      .populate('patient', 'name email')
      .populate('doctor', 'name email');

    console.log(`💊 [MEDICATION] Created: ${medicineName} for patient ${patientId} by doctor ${req.userId}`);

    res.status(201).json({ success: true, data: { medication: populated } });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/medications/:id
 * Doctor: Update medication details.
 */
const updateMedication = async (req, res, next) => {
  try {
    const medication = await Medication.findOne({ _id: req.params.id, doctor: req.userId });
    if (!medication) {
      return res.status(404).json({ success: false, message: 'Medication not found or access denied.' });
    }

    const allowedUpdates = ['medicineName', 'dosage', 'schedule', 'totalTablets', 'tabletsPerDay', 'notes', 'isActive', 'endDate'];
    const updates = {};
    for (const key of allowedUpdates) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const updated = await Medication.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).populate('patient', 'name email').populate('doctor', 'name email');

    res.json({ success: true, data: { medication: updated } });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/medications/:id/log
 * Patient: Mark a dose as taken or missed.
 */
const logAdherence = async (req, res, next) => {
  try {
    const { status, date, scheduledTime, notes } = req.body;

    if (!['taken', 'missed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be "taken" or "missed".' });
    }

    const medication = await Medication.findOne({ _id: req.params.id, patient: req.userId });
    if (!medication) {
      return res.status(404).json({ success: false, message: 'Medication not found.' });
    }

    const logDate = date ? new Date(date) : new Date();

    const logEntry = {
      date: logDate,
      status,
      scheduledTime,
      notes,
      syncedAt: new Date(),
    };

    // Add log
    await Medication.findByIdAndUpdate(req.params.id, {
      $push: { adherenceLogs: logEntry },
    });

    // Deduct tablet if taken
    let refillInfo = null;
    if (status === 'taken') {
      refillInfo = await deductDoseAndCheckRefill(req.params.id);
    }

    // Recalculate risk
    const updatedMed = await Medication.findById(req.params.id);
    const { riskScore, riskLevel } = computeRisk(updatedMed.adherenceLogs);

    await Medication.findByIdAndUpdate(req.params.id, {
      riskScore,
      riskLevel,
      lastRiskCalculatedAt: new Date(),
    });

    // Check escalation
    const escalationResult = await checkAndEscalate(req.params.id);

    console.log(`📋 [LOG] ${medication.medicineName} → ${status} | Risk: ${riskLevel} (${riskScore})`);

    res.json({
      success: true,
      message: `Dose marked as ${status}.`,
      data: {
        logEntry,
        riskScore,
        riskLevel,
        escalation: escalationResult,
        refill: refillInfo,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/medications/:id/sync-logs
 * Patient: Sync offline logs batch.
 */
const syncOfflineLogs = async (req, res, next) => {
  try {
    const { logs } = req.body;

    if (!Array.isArray(logs) || logs.length === 0) {
      return res.status(400).json({ success: false, message: 'No logs provided.' });
    }

    const medication = await Medication.findOne({ _id: req.params.id, patient: req.userId });
    if (!medication) {
      return res.status(404).json({ success: false, message: 'Medication not found.' });
    }

    // Process each offline log
    const processedLogs = logs.map((l) => ({
      date: new Date(l.date),
      status: l.status,
      scheduledTime: l.scheduledTime,
      notes: l.notes,
      syncedAt: new Date(),
    }));

    await Medication.findByIdAndUpdate(req.params.id, {
      $push: { adherenceLogs: { $each: processedLogs } },
    });

    // Deduct tablets for taken doses
    const takenCount = processedLogs.filter((l) => l.status === 'taken').length;
    if (takenCount > 0) {
      await deductDoseAndCheckRefill(req.params.id, takenCount);
    }

    // Recalculate risk after sync
    const updatedMed = await Medication.findById(req.params.id);
    const { riskScore, riskLevel } = computeRisk(updatedMed.adherenceLogs);

    await Medication.findByIdAndUpdate(req.params.id, {
      riskScore,
      riskLevel,
      lastRiskCalculatedAt: new Date(),
    });

    // Check escalation
    await checkAndEscalate(req.params.id);

    console.log(`🔄 [SYNC] ${processedLogs.length} offline logs synced for medication ${req.params.id}`);

    res.json({
      success: true,
      message: `${processedLogs.length} logs synced successfully.`,
      data: { synced: processedLogs.length, riskScore, riskLevel },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/medications/:id/escalate
 * Doctor: Manually trigger escalation.
 */
const triggerManualEscalation = async (req, res, next) => {
  try {
    const result = await manualEscalation(req.params.id, req.userId);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/medications/:id/resolve-escalation
 * Doctor: Resolve/clear escalation flag.
 */
const clearEscalation = async (req, res, next) => {
  try {
    const result = await resolveEscalation(req.params.id);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/medications/sms-logs
 * Doctor: Get all SMS logs.
 */
const getSmslogs = async (req, res, next) => {
  try {
    const logs = getSMSLogs();
    res.json({ success: true, data: { logs } });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/medications/analytics
 * Doctor: Get adherence analytics.
 */
const getAnalytics = async (req, res, next) => {
  try {
    const medications = await Medication.find({ doctor: req.userId })
      .populate('patient', 'name')
      .lean({ virtuals: true });

    const totalMedications = medications.length;
    const criticalCount = medications.filter((m) => m.isCritical).length;
    const highRiskCount = medications.filter((m) => m.riskLevel === 'high').length;
    const mediumRiskCount = medications.filter((m) => m.riskLevel === 'medium').length;

    // Weekly adherence (last 7 days)
    const weeklyData = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toDateString();
      const label = date.toLocaleDateString('en', { weekday: 'short' });

      const allLogs = medications.flatMap((m) => m.adherenceLogs);
      const dayLogs = allLogs.filter((l) => new Date(l.date).toDateString() === dateStr);
      const taken = dayLogs.filter((l) => l.status === 'taken').length;
      const missed = dayLogs.filter((l) => l.status === 'missed').length;
      const adherence = dayLogs.length > 0 ? Math.round((taken / dayLogs.length) * 100) : 0;

      weeklyData.push({ day: label, taken, missed, adherence, total: dayLogs.length });
    }

    // Top 5 critical patients
    const patientRiskMap = {};
    for (const med of medications) {
      const pid = med.patient?._id?.toString();
      if (!pid) continue;
      if (!patientRiskMap[pid]) {
        patientRiskMap[pid] = {
          patientId: pid,
          patientName: med.patient.name,
          riskScore: 0,
          isCritical: false,
          medications: [],
        };
      }
      patientRiskMap[pid].riskScore = Math.max(patientRiskMap[pid].riskScore, med.riskScore || 0);
      patientRiskMap[pid].isCritical = patientRiskMap[pid].isCritical || med.isCritical;
      patientRiskMap[pid].medications.push(med.medicineName);
    }

    const topCritical = Object.values(patientRiskMap)
      .sort((a, b) => b.riskScore - a.riskScore)
      .slice(0, 5);

    res.json({
      success: true,
      data: {
        overview: { totalMedications, criticalCount, highRiskCount, mediumRiskCount },
        weeklyData,
        topCritical,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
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
};