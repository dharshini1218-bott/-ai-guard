/**
 * Feature 6 – Doctor–Patient Chat Page
 *
 * Doctor view: sidebar with patient list → click → open private chat window
 * Patient view: direct chat with their doctor
 *
 * Chat bubbles: Doctor = right (blue), Patient = left (gray)
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MessageCircle, Send, ArrowLeft, User, ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import AppLayout from '../layouts/AppLayout';
import type { ChatMessage, User as UserType } from '../types';
import * as chatService from '../services/chatService';

export default function ChatPage() {
    const { getAllPatients, getPatientById, users } = useApp();
    const { currentUser, isDoctor } = useAuth();

    // Which conversation is open
    const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [sending, setSending] = useState(false);
    const bottomRef = useRef<HTMLDivElement>(null);

    // Determine the other party name
    const selectedUser: UserType | undefined =
        isDoctor
            ? getPatientById(selectedUserId || '')
            : users.find((u) => u.role === 'doctor');

    // If patient, auto-select their doctor
    useEffect(() => {
        if (!isDoctor && !selectedUserId) {
            const doc = users.find((u) => u.role === 'doctor');
            if (doc) setSelectedUserId(doc.id);
        }
    }, [isDoctor, users, selectedUserId]);

    // Load messages whenever selectedUserId changes
    const loadMessages = useCallback(() => {
        if (!currentUser || !selectedUserId) return;
        const hist = chatService.getChatHistory(currentUser.id, selectedUserId);
        setMessages(hist);
        chatService.markMessagesRead(currentUser.id, selectedUserId);
    }, [currentUser, selectedUserId]);

    useEffect(() => {
        loadMessages();
    }, [loadMessages]);

    // Scroll to bottom on new messages
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = () => {
        if (!input.trim() || !currentUser || !selectedUserId) return;
        setSending(true);
        chatService.sendMessage(
            currentUser.id,
            selectedUserId,
            input.trim(),
            currentUser.role as 'doctor' | 'patient'
        );
        setInput('');
        loadMessages();
        setSending(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const patients = getAllPatients();

    return (
        <AppLayout>
            <div className="flex h-[calc(100vh-140px)] bg-white rounded-2xl shadow-md border border-gray-200 overflow-hidden">

                {/* ── Sidebar (doctors see patient list; patients see single doctor) ── */}
                {isDoctor && (
                    <div className="w-72 flex-shrink-0 border-r border-gray-200 flex flex-col bg-gray-50">
                        {/* Sidebar header */}
                        <div className="p-4 border-b border-gray-200 bg-white">
                            <div className="flex items-center gap-2">
                                <MessageCircle className="w-5 h-5 text-blue-600" />
                                <h2 className="font-bold text-gray-800">Patient Chats</h2>
                            </div>
                            <p className="text-xs text-gray-400 mt-0.5">Select a patient to chat</p>
                        </div>

                        {/* Patient list */}
                        <div className="flex-1 overflow-y-auto">
                            {patients.length === 0 ? (
                                <div className="p-6 text-center text-gray-400 text-sm">No patients yet</div>
                            ) : (
                                patients.map((patient) => {
                                    const unread = currentUser
                                        ? chatService.getUnreadCount(currentUser.id, patient.id)
                                        : 0;
                                    const isSelected = selectedUserId === patient.id;
                                    return (
                                        <button
                                            key={patient.id}
                                            onClick={() => setSelectedUserId(patient.id)}
                                            className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-all border-b border-gray-100 ${isSelected
                                                    ? 'bg-blue-50 border-l-4 border-l-blue-600'
                                                    : 'hover:bg-gray-100'
                                                }`}
                                        >
                                            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                                                {patient.name.charAt(0)}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className={`text-sm font-medium truncate ${isSelected ? 'text-blue-700' : 'text-gray-800'}`}>
                                                    {patient.name}
                                                </p>
                                                <p className="text-xs text-gray-400 truncate">{patient.email}</p>
                                            </div>
                                            {unread > 0 && (
                                                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center">
                                                    {unread}
                                                </span>
                                            )}
                                            <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0" />
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </div>
                )}

                {/* ── Chat Window ── */}
                <div className="flex-1 flex flex-col">
                    {!selectedUserId ? (
                        /* Empty state */
                        <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
                            <MessageCircle className="w-16 h-16 mb-4 opacity-20" />
                            <p className="font-medium">Select a patient to start chatting</p>
                        </div>
                    ) : (
                        <>
                            {/* Chat header */}
                            <div className="px-5 py-4 border-b border-gray-200 bg-white flex items-center gap-3">
                                {isDoctor && (
                                    <button
                                        onClick={() => setSelectedUserId(null)}
                                        className="md:hidden p-1 rounded-lg text-gray-400 hover:text-gray-700"
                                    >
                                        <ArrowLeft className="w-5 h-5" />
                                    </button>
                                )}
                                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-bold text-sm">
                                    {selectedUser?.name?.charAt(0) || <User className="w-4 h-4" />}
                                </div>
                                <div>
                                    <p className="font-semibold text-gray-800 text-sm">{selectedUser?.name || 'Unknown'}</p>
                                    <p className="text-xs text-emerald-500 flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                                        Online
                                    </p>
                                </div>
                            </div>

                            {/* Messages area */}
                            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 bg-gray-50">
                                {messages.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center h-full text-gray-400">
                                        <MessageCircle className="w-10 h-10 mb-2 opacity-20" />
                                        <p className="text-sm">No messages yet. Send the first message!</p>
                                    </div>
                                ) : (
                                    messages.map((msg) => {
                                        const isMine = msg.senderId === currentUser?.id;
                                        const time = new Date(msg.timestamp).toLocaleTimeString('en', {
                                            hour: '2-digit',
                                            minute: '2-digit',
                                        });
                                        return (
                                            <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                                                <div className={`max-w-[75%] ${isMine ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
                                                    <div
                                                        className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm ${isMine
                                                                ? 'bg-blue-600 text-white rounded-tr-sm'
                                                                : 'bg-white text-gray-800 border border-gray-200 rounded-tl-sm'
                                                            }`}
                                                    >
                                                        {msg.message}
                                                    </div>
                                                    <p className="text-[10px] text-gray-400 px-1">{time}</p>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                                <div ref={bottomRef} />
                            </div>

                            {/* Input area */}
                            <div className="px-4 py-3 border-t border-gray-200 bg-white flex items-end gap-3">
                                <textarea
                                    id="chat-input"
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    placeholder={`Message ${selectedUser?.name || ''}... (Enter to send)`}
                                    rows={1}
                                    className="flex-1 resize-none px-4 py-2.5 rounded-xl border border-gray-300 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition-all"
                                    style={{ minHeight: '44px', maxHeight: '120px' }}
                                />
                                <button
                                    id="chat-send-btn"
                                    onClick={handleSend}
                                    disabled={!input.trim() || sending}
                                    className="flex-shrink-0 w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center hover:bg-blue-700 transition-all disabled:opacity-50 shadow"
                                >
                                    <Send className="w-4 h-4" />
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
