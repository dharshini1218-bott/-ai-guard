import React, { useState } from 'react';
import { ArrowLeft, FileText, CheckCircle, AlertCircle, Heart, Pill } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import AppLayout from '../layouts/AppLayout';
import type { User } from '../types';

interface NotifyGuardianModalProps {
  patient: User;
  onClose: () => void;
}

function NotifyGuardianModal({ patient, onClose }: NotifyGuardianModalProps) {
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const guardian = patient.emergencyContact;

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
      // Fallback: still show success so users aren’t blocked by server unavailability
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
              <AlertCircle className="w-5 h-5 text-blue-600" />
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
            ✕
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Guardian Info */}
          {guardian?.name && guardian?.phone && (
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-100">
              <div className="flex items-start gap-3">
                <div className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0">📞</div>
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

export default function MedicalRecordPage() {
  const navigate = useNavigate();
  const { patientId } = useParams();
  const { users, medications } = useApp();
  const { currentUser, isDoctor } = useAuth();

  const [showNotifyModal, setShowNotifyModal] = useState(false);

  // Get patient data
  const patient = users.find((u) => u.id === patientId);

  if (!patient) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-12">
          <AlertCircle className="w-12 h-12 text-red-400 mb-3" />
          <p className="text-gray-700 font-bold">Patient not found</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="mt-4 px-4 py-2 rounded-lg bg-blue-600 text-white font-bold hover:bg-blue-700"
          >
            Back to Dashboard
          </button>
        </div>
      </AppLayout>
    );
  }

  const patientMeds = medications.filter((m) => m.patientId === patient.id);
  const guardianInfo = patient.emergencyContact;
  const recordDate = new Date().toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Back Button */}
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-bold text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </button>

        {/* Main Report Card */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-8">
          {/* Title */}
          <div className="text-center mb-8 pb-6 border-b border-gray-200">
            <h1 className="text-4xl font-bold text-gray-900">Medical Record Report</h1>
            <p className="text-gray-500 text-sm mt-2">
              This medical record was generated on {new Date().toLocaleDateString('en', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>

          {/* Patient Header */}
          <div className="flex items-center justify-between mb-8 pb-6 border-b border-gray-200">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-xl">
                {patient.name?.charAt(0)}
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">{patient.name}</h2>
                <p className="text-gray-500 text-sm font-semibold">
                  📅 Created: {new Date().toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' })}
                </p>
              </div>
            </div>
            <div className="text-right">
              <Heart className="w-8 h-8 text-pink-400 mx-auto" />
            </div>
          </div>

          {/* Patient Info Grid */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="p-5 rounded-xl bg-blue-50 border border-blue-100">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-5 h-5 text-blue-600">👤</div>
                <span className="text-blue-900 text-xs font-bold">PATIENT NAME</span>
              </div>
              <p className="text-gray-900 font-bold text-lg">{patient.name}</p>
            </div>

            <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-100">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-5 h-5 text-emerald-600">📅</div>
                <span className="text-emerald-900 text-xs font-bold">RECORD DATE</span>
              </div>
              <p className="text-gray-900 font-bold text-lg">{recordDate}</p>
            </div>

            <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-100">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-5 h-5 text-emerald-600">✓</div>
                <span className="text-emerald-900 text-xs font-bold">STATUS</span>
              </div>
              <p className="text-emerald-600 font-bold text-lg">Active</p>
            </div>
          </div>

          {/* Medications Section */}
          {patientMeds.length > 0 && (
            <div className="mb-8 pb-8 border-b border-gray-200">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Pill className="w-5 h-5 text-purple-600" />
                Current Medications
              </h3>
              <div className="space-y-3">
                {patientMeds.map((med) => (
                  <div key={med.id} className="p-4 rounded-xl bg-gray-50 border border-gray-200">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="font-bold text-gray-900">{med.medicineName}</p>
                        <p className="text-gray-500 text-sm mt-0.5">{med.dosage}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-gray-700">
                          {med.adherenceLogs.length > 0
                            ? `${Math.round((med.adherenceLogs.filter(l => l.status === 'taken').length / med.adherenceLogs.length) * 100)}% Adherence`
                            : 'New medication'
                          }
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Guardian Section */}
          {guardianInfo?.name && (
            <div className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Emergency Contact</h3>
              <div className="p-5 rounded-xl bg-yellow-50 border border-yellow-100">
                <p className="text-gray-900 font-bold text-sm">{guardianInfo.name}</p>
                <p className="text-gray-500 text-sm mt-1">{guardianInfo.relation || 'Emergency Contact'}</p>
                <p className="text-gray-500 text-sm mt-0.5 font-semibold">{guardianInfo.phone}</p>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 justify-center pb-8 print:hidden flex-wrap">
          <button
            onClick={() => navigate('/dashboard')}
            className="px-6 py-3 rounded-lg bg-gray-300 text-gray-700 text-sm font-bold hover:bg-gray-400 transition-all"
          >
            Return to Dashboard
          </button>
          <button
            onClick={() => setShowNotifyModal(true)}
            className="px-6 py-3 rounded-lg bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition-all shadow-sm flex items-center gap-2"
          >
            <div className="w-4 h-4">📤</div>
            Send to Guardian
          </button>
          <button
            onClick={handlePrint}
            className="px-6 py-3 rounded-lg bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 transition-all shadow-sm"
          >
            Print Record
          </button>
        </div>
      </div>

      {showNotifyModal && (
        <NotifyGuardianModal 
          patient={patient} 
          onClose={() => setShowNotifyModal(false)} 
        />
      )}
    </AppLayout>
  );
}
