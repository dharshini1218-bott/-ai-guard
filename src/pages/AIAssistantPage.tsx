/**
 * AIAssistantPage.tsx
 *
 * Dedicated AI Assistant page accessible from the sidebar.
 * - Patients: Get app navigation help and medication guidance
 * - Doctors: Get medication suggestions and clinical reference
 *
 * Uses simulated responses (ready for real AI API integration).
 */

import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Sparkles, Trash2, Lightbulb } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AppLayout from '../layouts/AppLayout';
import { getAIResponse, createMessage, type AIMessage } from '../services/aiAssistantService';

const PATIENT_SUGGESTIONS = [
    'How do I view my medications?',
    'What\'s my adherence score?',
    'How do I contact my doctor?',
    'Where is my medication schedule?',
    'How do I refill my medicine?',
];

const DOCTOR_SUGGESTIONS = [
    'Suggest medications for hypertension',
    'Diabetes treatment options',
    'Cholesterol management',
    'Pain management options',
    'Empiric antibiotics for infection',
];

export default function AIAssistantPage() {
    const { currentUser, isDoctor } = useAuth();
    const [messages, setMessages] = useState<AIMessage[]>([]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const bottomRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    // Auto-scroll to bottom
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isTyping]);

    // Show welcome message on mount
    useEffect(() => {
        const welcome = createMessage('assistant',
            isDoctor
                ? '👋 **Hello, Doctor!** I\'m your MedGuard AI Assistant.\n\nI can suggest medications based on conditions, provide dosage info, and help you navigate the platform.\n\nTry asking about **hypertension**, **diabetes**, **pain management**, or type **"help"** for a full list.'
                : '👋 **Hello!** I\'m your MedGuard AI Assistant.\n\nI can help you navigate the app, understand your medication schedule, and answer questions about your health tracking.\n\nTry asking about your **medications**, **schedule**, **adherence**, or type **"help"** for more options.'
        );
        setMessages([welcome]);
    }, [isDoctor]);

    const handleSend = async (text?: string) => {
        const msgText = (text || input).trim();
        if (!msgText || isTyping) return;

        const userMsg = createMessage('user', msgText);
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsTyping(true);

        try {
            const role = isDoctor ? 'doctor' : 'patient';
            const response = await getAIResponse(msgText, role);
            const aiMsg = createMessage('assistant', response);
            setMessages(prev => [...prev, aiMsg]);
        } catch {
            const errorMsg = createMessage('assistant', '❌ Sorry, I encountered an error. Please try again.');
            setMessages(prev => [...prev, errorMsg]);
        } finally {
            setIsTyping(false);
            inputRef.current?.focus();
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const clearChat = () => {
        const welcome = createMessage('assistant',
            isDoctor
                ? '👋 Chat cleared. How can I help you, Doctor?'
                : '👋 Chat cleared. What would you like help with?'
        );
        setMessages([welcome]);
    };

    const suggestions = isDoctor ? DOCTOR_SUGGESTIONS : PATIENT_SUGGESTIONS;

    // Simple markdown-like rendering for bold text and line breaks
    const renderContent = (content: string) => {
        return content.split('\n').map((line, i) => {
            const parts = line.split(/(\*\*[^*]+\*\*)/g).map((part, j) => {
                if (part.startsWith('**') && part.endsWith('**')) {
                    return <strong key={j} className="font-bold">{part.slice(2, -2)}</strong>;
                }
                return <span key={j}>{part}</span>;
            });
            return (
                <React.Fragment key={i}>
                    {i > 0 && <br />}
                    {parts}
                </React.Fragment>
            );
        });
    };

    return (
        <AppLayout>
            <div className="flex flex-col h-[calc(100vh-64px)] max-w-4xl mx-auto">
                {/* Header */}
                <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-violet-50 to-indigo-50">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-200">
                                <Bot className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                    AI Assistant
                                    <Sparkles className="w-4 h-4 text-violet-500" />
                                </h1>
                                <p className="text-xs text-gray-500">
                                    {isDoctor ? 'Clinical reference & medication suggestions' : 'App guidance & medication help'}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={clearChat}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                            title="Clear chat"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            Clear
                        </button>
                    </div>
                </div>

                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 bg-gray-50/50">
                    {messages.map((msg) => (
                        <div
                            key={msg.id}
                            className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                        >
                            {msg.role === 'assistant' && (
                                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center flex-shrink-0 mt-1">
                                    <Bot className="w-4 h-4 text-white" />
                                </div>
                            )}
                            <div
                                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${msg.role === 'user'
                                        ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-br-md'
                                        : 'bg-white text-gray-800 border border-gray-100 rounded-bl-md'
                                    }`}
                            >
                                {renderContent(msg.content)}
                                <div className={`text-[10px] mt-2 ${msg.role === 'user' ? 'text-blue-200' : 'text-gray-400'}`}>
                                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </div>
                            </div>
                            {msg.role === 'user' && (
                                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-600 flex items-center justify-center flex-shrink-0 mt-1">
                                    <User className="w-4 h-4 text-white" />
                                </div>
                            )}
                        </div>
                    ))}

                    {/* Typing indicator */}
                    {isTyping && (
                        <div className="flex gap-3">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center flex-shrink-0">
                                <Bot className="w-4 h-4 text-white" />
                            </div>
                            <div className="bg-white border border-gray-100 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
                                <div className="flex gap-1.5">
                                    <span className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                    <span className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                    <span className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Quick Suggestions (only show if < 3 messages) */}
                    {messages.length <= 1 && !isTyping && (
                        <div className="pt-4">
                            <div className="flex items-center gap-2 mb-3">
                                <Lightbulb className="w-4 h-4 text-amber-500" />
                                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Quick prompts</span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {suggestions.map((s, i) => (
                                    <button
                                        key={i}
                                        onClick={() => handleSend(s)}
                                        className="px-3 py-2 text-xs font-medium text-violet-700 bg-violet-50 hover:bg-violet-100 border border-violet-200 rounded-xl transition-all hover:shadow-sm"
                                    >
                                        {s}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    <div ref={bottomRef} />
                </div>

                {/* Input Area */}
                <div className="px-6 py-4 border-t border-gray-200 bg-white">
                    <div className="flex items-end gap-3">
                        <textarea
                            ref={inputRef}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder={isDoctor ? 'Ask about medications, conditions...' : 'Ask about your medications, schedule...'}
                            rows={1}
                            disabled={isTyping}
                            className="flex-1 resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            style={{ minHeight: '44px', maxHeight: '120px' }}
                        />
                        <button
                            onClick={() => handleSend()}
                            disabled={!input.trim() || isTyping}
                            className="w-11 h-11 flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white hover:from-violet-700 hover:to-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg shadow-violet-200 hover:shadow-violet-300 flex-shrink-0"
                        >
                            <Send className="w-4 h-4" />
                        </button>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-2 text-center">
                        {isDoctor
                            ? '⚕️ All medication suggestions are advisory only. Clinical judgment takes priority.'
                            : '🔒 For medical advice, please consult your doctor directly.'}
                    </p>
                </div>
            </div>
        </AppLayout>
    );
}
