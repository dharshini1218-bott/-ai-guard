const express = require("express");
const router = express.Router();
const { notifyEmergency, notifyGuardian, sendMedicalRecord } = require("../controllers/emergencyController");

/**
 * Notify Guardian with custom message:
 * POST /api/emergency/notify-guardian
 * Body: { patientId, patientName, guardianName, guardianPhone, message }
 */
router.post("/notify-guardian", notifyGuardian);

/**
 * Send Medical Record to Guardian:
 * POST /api/emergency/send-medical-record
 * Body: { patientId, patientName, guardianName, guardianPhone }
 */
router.post("/send-medical-record", sendMedicalRecord);

/**
 * Notify Emergency Contact Route:
 * POST /api/emergency/:patientId
 * Uses patient ID from URL parameter.
 * Secured via future JWT middleware.
 */
router.post("/:patientId", notifyEmergency);

module.exports = router;
