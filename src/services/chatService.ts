/**
 * MedGuard AI – Chat Service (Feature 6)
 *
 * localStorage-based chat storage for the frontend demo.
 * Mirrors the ChatMessage schema from the backend.
 */

import type { ChatMessage } from '../types';

const CHAT_KEY = 'medguard_chat_messages';

/**
 * Load all chat messages from localStorage.
 */
export function getAllMessages(): ChatMessage[] {
    try {
        const raw = localStorage.getItem(CHAT_KEY);
        return raw ? (JSON.parse(raw) as ChatMessage[]) : [];
    } catch {
        return [];
    }
}

/**
 * Persist all messages back to localStorage.
 */
function saveMessages(messages: ChatMessage[]): void {
    localStorage.setItem(CHAT_KEY, JSON.stringify(messages));
}

/**
 * Send a new message between two users.
 */
export function sendMessage(
    senderId: string,
    receiverId: string,
    message: string,
    senderRole: 'doctor' | 'patient'
): ChatMessage {
    const msg: ChatMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        senderId,
        receiverId,
        message: message.trim(),
        senderRole,
        timestamp: new Date().toISOString(),
        read: false,
    };

    const existing = getAllMessages();
    saveMessages([...existing, msg]);
    return msg;
}

/**
 * Get chat history between two specific users (regardless of who sent what).
 */
export function getChatHistory(userId1: string, userId2: string): ChatMessage[] {
    const all = getAllMessages();
    return all
        .filter(
            (m) =>
                (m.senderId === userId1 && m.receiverId === userId2) ||
                (m.senderId === userId2 && m.receiverId === userId1)
        )
        .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

/**
 * Mark messages as read when patient opens conversation.
 */
export function markMessagesRead(currentUserId: string, otherUserId: string): void {
    const all = getAllMessages();
    const updated = all.map((m) =>
        m.senderId === otherUserId && m.receiverId === currentUserId ? { ...m, read: true } : m
    );
    saveMessages(updated);
}

/**
 * Count unread messages for a user from a specific sender.
 */
export function getUnreadCount(receiverId: string, senderId: string): number {
    return getAllMessages().filter(
        (m) => m.receiverId === receiverId && m.senderId === senderId && !m.read
    ).length;
}

// ─── API Integration (Feature 6 Backend Connection) ─────────────────────────

const API_BASE = 'http://localhost:5000/api';

/**
 * Fetch chat history from the backend for the logged-in patient.
 */
export async function fetchPatientMessages(token: string): Promise<ChatMessage[]> {
    const res = await fetch(`${API_BASE}/chat/patient`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message || 'Failed to fetch messages');
    return json.data.messages;
}

/**
 * Send a message via the backend API.
 * For patients, the backend automatically assigns the receiverId to their doctor.
 */
export async function sendMessageToApi(token: string, message: string): Promise<ChatMessage> {
    const res = await fetch(`${API_BASE}/chat/sendMessage`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        },
        // We only need to send the message. Backend chatController ignores receiverId for patients.
        body: JSON.stringify({ message })
    });

    const json = await res.json();
    if (!json.success) throw new Error(json.message || 'Failed to send message');
    return json.data.message;
}
