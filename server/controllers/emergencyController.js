const User = require("../models/User");
const { sendEmergencyAlert } = require("../services/alertService");
const { sendSMS } = require("../services/smsService");

/**
 * Controller to trigger an emergency alert.
 * 1. Fetches patient by ID
 * 2. Calls alertService.sendEmergencyAlert(patient)
 * 3. Responds with success and notification message
 */
exports.notifyEmergency = async (req, res) => {
    try {
        const { patientId } = req.params;
        let patient = null;

        // 1. Try fetching from MongoDB if the ID looks like an ObjectId
        const mongoose = require("mongoose");
        if (mongoose.Types.ObjectId.isValid(patientId)) {
            patient = await User.findById(patientId);
        }

        // 2. Fallback: If not found in DB or invalid ID, simulate based on the ID string
        // (Useful because the frontend uses localStorage-based mock IDs: user_...)
        if (!patient) {
            console.log(`[SIMULATION] Sending alert for mock patient ID: ${patientId}`);
            // Provide a mock patient object for the alert service
            patient = {
                id: patientId,
                name: "Demo Patient (Mock)",
                emergencyContact: {
                    name: "Emergency Contact",
                    phone: "+1-555-0000",
                }
            };
        }

        // 3. Call the modular alert service
        const result = await sendEmergencyAlert(patient);

        if (result.success) {
            return res.status(200).json({
                success: true,
                message: "Notification Sent",
                details: result.message
            });
        } else {
            return res.status(400).json({ success: false, message: result.message });
        }
    } catch (err) {
        console.error("Emergency Alert Controller Error:", err);
        res.status(500).json({ success: false, message: "Error processing emergency request." });
    }
};

/**
 * Notify Guardian with custom message
 * Body: { patientId, patientName, guardianName, guardianPhone, message }
 */
exports.notifyGuardian = async (req, res) => {
    try {
        const { patientId, patientName, guardianName, guardianPhone, message } = req.body;

        if (!guardianPhone || !message) {
            return res.status(400).json({
                success: false,
                message: "Guardian phone and message are required"
            });
        }

        // Send SMS to guardian with custom message
        const smsResult = await sendSMS({
            to: guardianPhone,
            recipientName: guardianName || 'Guardian',
            message: `MedGuard Alert for ${patientName}: ${message}`,
            type: 'guardian-notification'
        });

        return res.status(200).json({
            success: true,
            message: "Notification sent to guardian",
            details: smsResult
        });
    } catch (err) {
        console.error("Notify Guardian Error:", err);
        res.status(500).json({ success: false, message: "Error sending guardian notification" });
    }
};

/**
 * Send Medical Record to Guardian
 * Body: { patientId, patientName, guardianName, guardianPhone }
 */
exports.sendMedicalRecord = async (req, res) => {
    try {
        const { patientId, patientName, guardianName, guardianPhone } = req.body;

        if (!guardianPhone) {
            return res.status(400).json({
                success: false,
                message: "Guardian phone is required"
            });
        }

        // Send SMS to guardian with medical record notification
        const smsResult = await sendSMS({
            to: guardianPhone,
            recipientName: guardianName || 'Guardian',
            message: `Medical Record Update for ${patientName}: A comprehensive medical record including medications, adherence data, and vital information has been generated and is ready for review.`,
            type: 'medical-record'
        });

        return res.status(200).json({
            success: true,
            message: "Medical record sent to guardian",
            details: smsResult
        });
    } catch (err) {
        console.error("Send Medical Record Error:", err);
        res.status(500).json({ success: false, message: "Error sending medical record" });
    }
};
