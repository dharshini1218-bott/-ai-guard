/**
 * MedGuard AI – Chat Controller (Feature 6)
 *
 * Handles storing and retrieving private messages between doctor and patient.
 * Routes:
 *   POST /api/chat/sendMessage
 *   GET  /api/chat/:patientId
 */

const ChatMessage = require('../models/ChatMessage');
const User = require('../models/User');

/**
 * POST /api/chat/sendMessage
 * Body: { receiverId, message }
 * Auth: req.userId, req.user.role
 */
const sendMessage = async (req, res, next) => {
    try {
        let { receiverId, message } = req.body;

        if (!message || message.trim() === '') {
            return res.status(400).json({
                success: false,
                message: 'message is required.',
            });
        }

        // If the sender is a patient, they can ONLY send to their assigned doctor.
        // Ignore any provided receiverId and force it to the assignedDoctor.
        if (req.user.role === 'patient') {
            const patient = await User.findById(req.userId);
            if (!patient || !patient.assignedDoctor) {
                return res.status(403).json({
                    success: false,
                    message: 'Patient does not have an assigned doctor.',
                });
            }
            receiverId = patient.assignedDoctor.toString();
        } else if (req.user.role === 'doctor') {
            if (!receiverId) {
                return res.status(400).json({
                    success: false,
                    message: 'receiverId is required for doctors sending messages.',
                });
            }
            // Verify that the doctor is actually assigned to this patient
            const patient = await User.findById(receiverId);
            if (!patient || patient.assignedDoctor?.toString() !== req.userId) {
                return res.status(403).json({
                    success: false,
                    message: 'You can only message patients assigned to you.',
                });
            }
        }

        const chatMessage = await ChatMessage.create({
            senderId: req.userId,
            receiverId,
            message: message.trim(),
            senderRole: req.user.role,  // 'doctor' or 'patient'
            timestamp: new Date(),
        });

        console.log(
            `💬 [CHAT] ${req.user.role} (${req.userId}) → ${receiverId}: "${message.slice(0, 40)}..."`
        );

        res.status(201).json({ success: true, data: { message: chatMessage } });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/chat/:patientId
 * Returns full conversation between the calling doctor and the specified patient.
 */
const getChatHistory = async (req, res, next) => {
    try {
        const { patientId } = req.params;

        // Verify that the calling doctor is assigned to this patient
        if (req.user.role === 'doctor') {
            const patient = await User.findById(patientId);
            if (!patient || patient.assignedDoctor?.toString() !== req.userId) {
                return res.status(403).json({
                    success: false,
                    message: 'You can only view chat history for patients assigned to you.',
                });
            }
        }

        // Fetch messages in both directions between the two users
        const messages = await ChatMessage.find({
            $or: [
                { senderId: req.userId, receiverId: patientId },
                { senderId: patientId, receiverId: req.userId },
            ],
        })
            .sort({ timestamp: 1 })  // chronological order
            .lean();

        res.json({ success: true, data: { messages } });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/chat/patient
 * Returns full conversation history for the logged in patient (their sent and received messages) with their assigned doctor.
 */
const getPatientChatHistory = async (req, res, next) => {
    try {
        const patientId = req.userId;
        const patient = await User.findById(patientId);

        if (!patient || !patient.assignedDoctor) {
            return res.json({ success: true, data: { messages: [] } });
        }

        const doctorId = patient.assignedDoctor.toString();

        const messages = await ChatMessage.find({
            $or: [
                { senderId: patientId, receiverId: doctorId },
                { senderId: doctorId, receiverId: patientId },
            ],
        })
            .sort({ timestamp: 1 })  // chronological order
            .lean();

        res.json({ success: true, data: { messages } });
    } catch (error) {
        next(error);
    }
};

module.exports = { sendMessage, getChatHistory, getPatientChatHistory };
