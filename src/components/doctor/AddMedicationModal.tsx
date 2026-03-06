import React, { useState } from 'react';
import { X, Plus, Clock, Pill, ChevronDown } from 'lucide-react';
import type { AddMedicationData, ScheduleItem, ScheduleTime } from '../../types';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';

interface AddMedicationModalProps {
  onClose: () => void;
  preselectedPatientId?: string;
}

const SCHEDULE_OPTIONS: { value: ScheduleTime; label: string; time: string }[] = [
  { value: 'morning', label: 'Morning', time: '8:00 AM' },
  { value: 'afternoon', label: 'Afternoon', time: '12:00 PM' },
  { value: 'evening', label: 'Evening', time: '6:00 PM' },
  { value: 'night', label: 'Night', time: '10:00 PM' },
  { value: 'custom', label: 'Custom', time: '' },
];

export default function AddMedicationModal({ onClose, preselectedPatientId }: AddMedicationModalProps) {
  const { addMedication, getAllPatients } = useApp();
  const { currentUser } = useAuth();
  const patients = getAllPatients();

  const [form, setForm] = useState({
    medicineName: '',
    description: '',
    dosage: '',
    totalTablets: 30,
    tabletsPerDay: 1,
    patientId: preselectedPatientId || (patients[0]?.id || ''),
    notes: '',
  });
  const [schedules, setSchedules] = useState<ScheduleItem[]>([
    { time: 'morning', label: '8:00 AM' },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'number' ? Number(value) : value,
    }));
  };

  const addSchedule = (time: ScheduleTime) => {
    const opt = SCHEDULE_OPTIONS.find((o) => o.value === time);
    if (!schedules.find((s) => s.time === time)) {
      setSchedules((prev) => [...prev, { time, label: opt?.time || '' }]);
    }
  };

  const removeSchedule = (time: ScheduleTime) => {
    setSchedules((prev) => prev.filter((s) => s.time !== time));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (schedules.length === 0) {
      setError('Please add at least one schedule');
      return;
    }
    if (!form.patientId) {
      setError('Please select a patient');
      return;
    }

    setLoading(true);
    try {
      const data: AddMedicationData = {
        medicineName: form.medicineName,
        description: form.description || undefined,
        dosage: form.dosage,
        schedule: schedules,
        totalTablets: form.totalTablets,
        tabletsPerDay: form.tabletsPerDay,
        patientId: form.patientId,
        notes: form.notes || undefined,
      };

      addMedication(data);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add medication');
    } finally {
      setLoading(false);
    }
  };

  const daysLeft = form.tabletsPerDay > 0 ? Math.floor(form.totalTablets / form.tabletsPerDay) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-700/50 rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-700/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-500/20 flex items-center justify-center">
              <Pill className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h2 className="text-white font-bold">Add Medication</h2>
              <p className="text-slate-400 text-xs">Assign medication to patient</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/50 transition-all">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{error}</div>
          )}

          {/* Patient */}
          {!preselectedPatientId && (
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Patient</label>
              <div className="relative">
                <select name="patientId" value={form.patientId} onChange={handleChange} required
                  className="w-full px-4 py-3 rounded-xl bg-slate-800/50 border border-slate-600/50 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 appearance-none">
                  <option value="">Select a patient...</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id} className="bg-slate-800">{p.name} — {p.email}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              </div>
            </div>
          )}

          {/* Medicine Name */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Medicine Name</label>
            <input name="medicineName" type="text" value={form.medicineName} onChange={handleChange} required
              placeholder="e.g., Metformin 500mg"
              className="w-full px-4 py-3 rounded-xl bg-slate-800/50 border border-slate-600/50 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all" />
          </div>

          {/* Medicine Description */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Medicine Description</label>
            <textarea name="description" value={form.description} onChange={handleChange} rows={2}
              placeholder="What this medicine treats, side effects, or other relevant info..."
              className="w-full px-4 py-3 rounded-xl bg-slate-800/50 border border-slate-600/50 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all resize-none" />
          </div>

          {/* Dosage */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Dosage Instructions</label>
            <input name="dosage" type="text" value={form.dosage} onChange={handleChange} required
              placeholder="e.g., 500mg twice daily with food"
              className="w-full px-4 py-3 rounded-xl bg-slate-800/50 border border-slate-600/50 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all" />
          </div>

          {/* Schedule */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Schedule</label>
            <div className="flex flex-wrap gap-2 mb-3">
              {SCHEDULE_OPTIONS.map((opt) => {
                const isSelected = schedules.some((s) => s.time === opt.value);
                return (
                  <button key={opt.value} type="button"
                    onClick={() => isSelected ? removeSchedule(opt.value) : addSchedule(opt.value)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-all ${isSelected
                      ? 'bg-blue-600 border-blue-500 text-white'
                      : 'bg-slate-800/50 border-slate-600/50 text-slate-400 hover:border-slate-500'
                      }`}>
                    <Clock className="w-3 h-3" />
                    {opt.label}
                    {opt.time && <span className="opacity-70">{opt.time}</span>}
                  </button>
                );
              })}
            </div>
            {schedules.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {schedules.map((s) => (
                  <span key={s.time} className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600/20 border border-blue-500/30 text-blue-300 text-xs">
                    {s.time} — {s.label}
                    <button type="button" onClick={() => removeSchedule(s.time)} className="ml-1 hover:text-red-400 transition-colors">×</button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Tablets */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Total Tablets</label>
              <input name="totalTablets" type="number" min={1} value={form.totalTablets} onChange={handleChange} required
                className="w-full px-4 py-3 rounded-xl bg-slate-800/50 border border-slate-600/50 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Tablets/Day</label>
              <input name="tabletsPerDay" type="number" min={1} value={form.tabletsPerDay} onChange={handleChange} required
                className="w-full px-4 py-3 rounded-xl bg-slate-800/50 border border-slate-600/50 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all" />
            </div>
          </div>

          {/* Days left preview */}
          <div className={`p-3 rounded-xl border text-sm flex items-center gap-2 ${daysLeft <= 3 ? 'bg-red-500/10 border-red-500/30 text-red-400' : daysLeft <= 7 ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400' : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'}`}>
            <Pill className="w-4 h-4 flex-shrink-0" />
            <span>Supply: <strong>{daysLeft} days</strong> ({form.totalTablets} tablets ÷ {form.tabletsPerDay}/day)</span>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Notes (Optional)</label>
            <textarea name="notes" value={form.notes} onChange={handleChange} rows={2} placeholder="Special instructions..."
              className="w-full px-4 py-3 rounded-xl bg-slate-800/50 border border-slate-600/50 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all resize-none" />
          </div>

          {/* Submit */}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-3 rounded-xl border border-slate-600/50 text-slate-400 font-medium hover:bg-slate-800/50 transition-all">
              Cancel
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold shadow-lg shadow-blue-500/20 hover:from-blue-500 hover:to-purple-500 transition-all disabled:opacity-60 flex items-center justify-center gap-2">
              {loading ? 'Adding...' : <><Plus className="w-4 h-4" /> Add Medication</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}