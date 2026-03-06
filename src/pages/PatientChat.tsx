/**
 * PatientChat.tsx
 *
 * Patient-side chat view for the MedGuard AI system.
 * Allows a patient to:
 *  - View all messages exchanged with their doctor
 *  - Send new messages to the doctor
 *
 * Chat bubble colors:
 *  - Patient (me)  → #10B981 (emerald)  — right side
 *  - Doctor        → #2563EB (blue)     — left side
 *
 * Designed to be Socket.IO-ready for future real-time upgrade.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Send, MessageCircle, ArrowLeft, User, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import AppLayout from '../layouts/AppLayout';
import type { ChatMessage } from '../types';
import * as chatService from '../services/chatService';

export default function PatientChat() {
    const { users } = useApp();
    const { currentUser } = useAuth();
    const navigate = useNavigate();

    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [sending, setSending] = useState(false);
    const [loading, setLoading] = useState(true);
    const bottomRef = useRef<HTMLDivElement>(null);

    // Auto-detect the patient's assigned doctor from the users list
    // (First doctor found — in a multi-doctor system this should use doctorId from user profile)
    const doctor = users.find((u) => u.role === 'doctor');

    const [error, setError] = useState<string | null>(null);

    /**
     * Load chat messages between this patient and their doctor.
     * Uses localStorage-based chatService (matches doctor's ChatPage approach).
     * Backend API functions in chatService.ts are ready for future migration.
     */
    const loadMessages = useCallback(() => {
        if (!currentUser || !doctor) { setLoading(false); return; }

        try {
            const history = chatService.getChatHistory(currentUser.id, doctor.id);
            setMessages(history);
            chatService.markMessagesRead(currentUser.id, doctor.id);
            setError(null);
        } catch (err) {
            console.error('Failed to load messages', err);
            setError('Error loading messages');
        } finally {
            setLoading(false);
        }
    }, [currentUser, doctor]);

    // Initial load
    useEffect(() => {
        loadMessages();
    }, [loadMessages]);

    // Scroll to the latest message whenever messages update
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    /**
     * Send a message from the patient to the doctor.
     * Uses localStorage-based chatService (matches doctor's ChatPage approach).
     */
    const handleSend = () => {
        if (!input.trim() || !currentUser || !doctor || sending) return;
        setSending(true);

        try {
            chatService.sendMessage(
                currentUser.id,
                doctor.id,
                input.trim(),
                'patient'
            );
            setInput('');
            loadMessages(); // Refresh to include the newly sent message
            setError(null);
        } catch (err) {
            console.error('Failed to send message', err);
            setError('Error sending message');
        } finally {
            setSending(false);
        }
    };

    // Allow Enter key to send (Shift+Enter for newline)
    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <AppLayout>
            <div className="flex flex-col h-[calc(100vh-140px)] bg-white rounded-2xl shadow-md border border-gray-200 overflow-hidden">

                {/* ── Header ── */}
                <div className="px-5 py-4 border-b border-gray-200 bg-white flex items-center gap-3 flex-shrink-0">
                    {/* Back to dashboard */}
                    <button
                        onClick={() => navigate('/dashboard')}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-all"
                        title="Back to Dashboard"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>

                    {/* Doctor avatar */}
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                        {doctor?.name?.charAt(0) ?? <User className="w-4 h-4" />}
                    </div>

                    <div className="flex-1">
                        <p className="font-semibold text-gray-800 text-sm">
                            {doctor?.name ?? 'Your Doctor'}
                        </p>
                        <p className="text-xs text-emerald-500 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                            Online
                        </p>
                    </div>

                    <MessageCircle className="w-5 h-5 text-gray-300" />
                </div>

                {/* ── Messages Area ── */}
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 bg-gray-50">
                    {!doctor ? (
                        /* No doctor assigned yet */
                        <div className="flex flex-col items-center justify-center h-full text-gray-400">
                            <MessageCircle className="w-12 h-12 mb-3 opacity-20" />
                            <p className="font-medium text-gray-600">No doctor assigned yet</p>
                            <p className="text-sm mt-1">Your doctor will be connected by the admin.</p>
                        </div>
                    ) : loading ? (
                        <div className="flex flex-col items-center justify-center h-full text-gray-400">
                            <RefreshCw className="w-8 h-8 mb-2 animate-spin text-emerald-500" />
                            <p className="text-sm">Loading messages...</p>
                        </div>
                    ) : messages.length === 0 ? (
                        /* Empty conversation */
                        <div className="flex flex-col items-center justify-center h-full text-gray-400">
                            <MessageCircle className="w-10 h-10 mb-2 opacity-20" />
                            <p className="text-sm">No messages yet. Say hello to your doctor!</p>
                        </div>
                    ) : (
                        /* Message bubbles */
                        messages.map((msg) => {
                            // "isMine" means the patient sent this message (or senderRole is patient)
                            const isMine = msg.senderRole === 'patient';

                            const time = new Date(msg.timestamp).toLocaleTimeString('en', {
                                hour: '2-digit',
                                minute: '2-digit',
                            });

                            return (
                                <div key={msg.id || (msg as any)._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-[75%] flex flex-col gap-1 ${isMine ? 'items-end' : 'items-start'}`}>
                                        {/* Sender label */}
                                        <span className="text-[10px] font-semibold text-gray-400 px-1">
                                            {isMine ? 'You' : (doctor?.name ?? 'Doctor')}
                                        </span>

                                        {/* Bubble */}
                                        <div
                                            className="px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm text-white"
                                            style={{
                                                backgroundColor: isMine ? '#10B981' : '#2563EB',
                                                borderBottomRightRadius: isMine ? '4px' : undefined,
                                                borderBottomLeftRadius: !isMine ? '4px' : undefined,
                                            }}
                                        >
                                            {msg.message}
                                        </div>

                                        {/* Timestamp */}
                                        <p className="text-[10px] text-gray-400 px-1">{time}</p>
                                    </div>
                                </div>
                            );
                        })
                    )}

                    {/* Scroll anchor */}
                    <div ref={bottomRef} />
                </div>

                {/* ── Input Area ── */}
                <div className="px-4 py-3 border-t border-gray-200 bg-white flex items-end gap-3 flex-shrink-0">
                    <textarea
                        id="patient-chat-input"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={doctor ? `Message ${doctor.name}... (Enter to send)` : 'No doctor assigned yet'}
                        disabled={!doctor}
                        rows={1}
                        className="flex-1 resize-none px-4 py-2.5 rounded-xl border border-gray-300 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        style={{ minHeight: '44px', maxHeight: '120px' }}
                    />
                    <button
                        id="patient-chat-send-btn"
                        onClick={handleSend}
                        disabled={!input.trim() || sending || !doctor}
                        className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-white transition-all disabled:opacity-50 shadow"
                        style={{ backgroundColor: '#10B981' }}
                        title="Send message"
                    >
                        <Send className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </AppLayout>
    );
}
