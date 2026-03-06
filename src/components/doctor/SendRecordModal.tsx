import React, { useState } from 'react';
import { X, FileText, Phone, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { User } from '../../types';

interface SendRecordModalProps {
  patient: User;
  onClose: () => void;
}

export default function SendRecordModal({ patient, onClose }: SendRecordModalProps) {
  const navigate = useNavigate();
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);

  const guardian = patient.emergencyContact || {
    name: patient.emergencyContactName,
    phone: patient.emergencyContactPhone,
    relation: 'Emergency Contact'
  };

  const handleSend = async () => {
    if (!guardian?.phone) return;
    setSending(true);

    try {
      const response = await fetch('http://localhost:5000/api/emergency/send-medical-record', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          patientId: patient.id,
          patientName: patient.name,
          guardianName: guardian.name,
          guardianPhone: guardian.phone,
        }),
      });

      const data = await response.json();
      if (data.success) {
        setSuccess(true);
        setTimeout(() => {
          onClose();
          navigate(`/medical-record/${patient.id}`);
        }, 1500);
      } else {
        alert(`Error: ${data.message}`);
      }
    } catch (error) {
      console.error('Failed to send medical record:', error);
      alert('Failed to send medical record');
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
            <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center border border-emerald-100">
              <FileText className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-gray-900 font-bold">Send Medical Record</h2>
              <p className="text-gray-500 text-xs">Patient: {patient.name}</p>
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
          {/* What's Included */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-pink-600 uppercase tracking-wider">RECORD WILL INCLUDE:</p>
            <div className="space-y-2.5">
              {[
                'Patient name & ID',
                'Current medications & dosages',
                'Adherence percentages per medication',
                'Previous medical record (if available)',
                'Date & doctor name',
              ].map((item, idx) => (
                <div key={idx} className="flex items-center gap-2.5 text-sm">
                  <div className="w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center flex-shrink-0">
                    <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <span className="text-gray-700 font-medium">{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Guardian Info */}
          {guardian?.name && guardian?.phone && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-emerald-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs font-bold text-emerald-900 mb-1">Will send SMS to Guardian:</p>
                  <p className="text-gray-900 font-bold text-sm">{guardian.name}</p>
                  <p className="text-gray-500 text-xs font-semibold mt-0.5">Phone: {guardian.phone}</p>
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          {!success && (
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
                disabled={sending || !guardian?.phone}
                className="flex-1 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 transition-all disabled:opacity-50 shadow-sm"
              >
                {sending ? 'Sending...' : 'Send to Guardian'}
              </button>
            </div>
          )}

          {/* Success Message */}
          {success && (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200">
              <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0" />
              <p className="text-emerald-700 text-sm font-bold">
                Medical record sent to {guardian?.name}!
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
