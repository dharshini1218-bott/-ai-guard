/**
 * MedGuard AI – Chat Service (Backend)
 *
 * Encapsulates MongoDB operations for ChatMessage.
 */

const ChatMessage = require('../models/ChatMessage');

/**
 * Save a new message.
 * @param {Object} data - { senderId, receiverId, message, senderRole, timestamp }
 * @returns {Promise<Object>} The saved message document.
 */
const saveMessage = async (data) => {
    return await ChatMessage.create(data);
};

/**
 * Get conversation history between two users.
 * @param {string} userId1 - ID of first user
 * @param {string} userId2 - ID of second user
 * @returns {Promise<Array>} Array of message documents sorted by timestamp.
 */
const getConversation = async (userId1, userId2) => {
    return await ChatMessage.find({
        $or: [
            { senderId: userId1, receiverId: userId2 },
            { senderId: userId2, receiverId: userId1 },
        ],
    })
        .sort({ timestamp: 1 })
        .lean();
};

module.exports = {
    saveMessage,
    getConversation
};
