/**
 * MedGuard AI – ChatMessage Model (Feature 6)
 *
 * Stores private messages between a doctor and patient.
 * Each message has a sender, receiver, message text, timestamp, and senderRole.
 */

const mongoose = require('mongoose');

const ChatMessageSchema = new mongoose.Schema(
    {
        // Reference to the User who sent the message
        senderId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Sender ID is required'],
        },

        // Reference to the User who receives the message
        receiverId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Receiver ID is required'],
        },

        // The text content of the message
        message: {
            type: String,
            required: [true, 'Message content is required'],
            trim: true,
            maxlength: [1000, 'Message cannot exceed 1000 characters'],
        },

        // Role of the sender: 'doctor' or 'patient'
        senderRole: {
            type: String,
            enum: ['doctor', 'patient'],
            required: [true, 'Sender role is required'],
        },

        // Timestamp of when the message was sent
        timestamp: {
            type: Date,
            default: Date.now,
        },

        // Optional read flag for future read-receipt feature
        read: {
            type: Boolean,
            default: false,
        },
    }
);

// Index for fast retrieval of conversation between two users
ChatMessageSchema.index({ senderId: 1, receiverId: 1, timestamp: 1 });
ChatMessageSchema.index({ receiverId: 1, senderId: 1 });

module.exports = mongoose.model('ChatMessage', ChatMessageSchema);
