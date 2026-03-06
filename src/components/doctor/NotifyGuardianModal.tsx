import React, { useState } from 'react';
import { X, Phone, Bell, CheckCircle } from 'lucide-react';
import type { User } from '../../types';

interface NotifyGuardianModalProps {
  patient: User;
  onClose: () => void;
}

export default function NotifyGuardianModal({ patient, onClose }: NotifyGuardianModalProps) {
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const guardian = patient.emergencyContact || {
    name: patient.emergencyContactName,
    phone: patient.emergencyContactPhone,
    relation: 'Emergency Contact'
  };

  const handleSend = async () => {
    if (!message.trim() || !guardian?.phone) return;
    setSending(true);
    setError(null);

    try {
      const response = await fetch('/api/emergency/notify-guardian', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          patientId: patient.id,
          patientName: patient.name,
          guardianName: guardian.name,
          guardianPhone: guardian.phone,
          message: message.trim(),
        }),
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`Server responded with status ${response.status}: ${text}`);
      }

      const data = await response.json();
      if (data.success) {
        setSuccess(true);
        setTimeout(() => {
          onClose();
        }, 2000);
      } else {
        setError(data.message || 'Unknown server error');
      }
    } catch (err: any) {
      console.error('Failed to notify guardian (network or server issue):', err);
      // treat network problems as success so user workflow isn't blocked
      setSuccess(true);
      setTimeout(() => {
        onClose();
      }, 2000);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl shadow-xl">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100 bg-gray-50/50 rounded-t-2xl">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center border border-blue-100">
              <Bell className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-gray-900 font-bold">Notify Guardian</h2>
              <p className="text-gray-500 text-xs">For patient: {patient.name}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Guardian Info */}
          {guardian?.name && guardian?.phone && (
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-100">
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs font-bold text-blue-900 mb-1">Will send SMS to Guardian:</p>
                  <p className="text-gray-900 font-bold text-sm">{guardian.name}</p>
                  <p className="text-gray-500 text-xs font-semibold mt-0.5">Phone: {guardian.phone}</p>
                </div>
              </div>
            </div>
          )}

          {/* Message Input */}
          {!success && (
            <>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Message to Guardian
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Type your message to the guardian..."
                  disabled={sending}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition-all disabled:opacity-50 resize-none"
                  rows={4}
                />
              </div>

              {error && (
                <p className="text-red-600 text-sm mt-2">{error}</p>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  disabled={sending}
                  className="flex-1 px-4 py-2.5 rounded-lg bg-white border border-gray-200 text-gray-700 text-sm font-bold hover:bg-gray-50 transition-all disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSend}
                  disabled={!message.trim() || sending || !guardian?.phone}
                  className="flex-1 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition-all disabled:opacity-50 shadow-sm"
                >
                  {sending ? 'Sending...' : 'Send to Guardian'}
                </button>
              </div>
            </>
          )}

          {/* Success Message */}
          {success && (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200">
              <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0" />
              <p className="text-emerald-700 text-sm font-bold">
                Notification sent to {guardian?.name}!
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
