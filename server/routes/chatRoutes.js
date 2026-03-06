/**
 * MedGuard AI – Chat Routes (Feature 6)
 *
 * Prefixed at /api/chat in server.js
 */

const express = require('express');
const { authenticate } = require('../middleware/auth');
const { sendMessage, getChatHistory, getPatientChatHistory } = require('../controllers/chatController');

const router = express.Router();

// All chat routes require authentication
router.use(authenticate);

/**
 * POST /api/chat/sendMessage
 * Send a new message to another user (doctor→patient or patient→doctor).
 * Body: { receiverId: string, message: string }
 */
router.post('/sendMessage', sendMessage);

/**
 * GET /api/chat/patient
 * Fetch full conversation history for the logged-in patient
 */
router.get('/patient', getPatientChatHistory);

/**
 * GET /api/chat/:patientId
 * Fetch full conversation history between the caller and the specified user.
 */
router.get('/:patientId', getChatHistory);

module.exports = router;
