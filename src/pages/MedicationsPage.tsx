import React, { useState } from 'react';
import { Search, Plus, Pill, AlertTriangle, CheckCircle, Clock, Edit2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import AppLayout from '../layouts/AppLayout';
import { SectionHeader, ProgressRing } from '../components/common/UIComponents';
import RiskBadge from '../components/common/UIComponents';
import AddMedicationModal from '../components/doctor/AddMedicationModal';
import { calculateRisk } from '../services/riskService';
import { calculateRefillStatus } from '../services/refillService';

export default function MedicationsPage() {
  const { medications, getAllPatients, triggerEscalation } = useApp();
  const { isDoctor, currentUser } = useAuth();
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [filterRisk, setFilterRisk] = useState<'all' | 'low' | 'medium' | 'high'>('all');

  const patients = getAllPatients();
  const getPatientName = (id: string) => patients.find((p) => p.id === id)?.name || 'Unknown';

  const myMeds = isDoctor
    ? medications
    : medications.filter((m) => m.patientId === currentUser?.id);

  const filtered = myMeds.filter((m) => {
    const matchSearch = m.medicineName.toLowerCase().includes(search.toLowerCase()) ||
      getPatientName(m.patientId).toLowerCase().includes(search.toLowerCase());
    const matchRisk = filterRisk === 'all' || m.riskLevel === filterRisk;
    return matchSearch && matchRisk;
  });

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-start justify-between">
          <SectionHeader
            title={isDoctor ? 'All Medications' : 'My Medications'}
            subtitle={`${myMeds.length} medications total`}
          />
          {isDoctor && (
            <button onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold shadow-lg shadow-blue-500/20 hover:from-blue-500 hover:to-purple-500 transition-all">
              <Plus className="w-4 h-4" />
              Add Medication
            </button>
          )}
        </div>

        {/* Search + Filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search medications..."
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 shadow-sm transition-all" />
          </div>
          <div className="flex gap-2">
            {(['all', 'low', 'medium', 'high'] as const).map((r) => (
              <button key={r} onClick={() => setFilterRisk(r)}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all capitalize ${filterRisk === r ? 'bg-blue-600 border-blue-600 text-white shadow-sm' : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300 hover:text-gray-900'
                  }`}>
                {r === 'all' ? 'All' : r === 'high' ? '🔴 High' : r === 'medium' ? '🟡 Med' : '🟢 Low'}
              </button>
            ))}
          </div>
        </div>

        {/* Medications Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((med) => {
            const risk = calculateRisk(med);
            const refill = calculateRefillStatus(med);
            const today = new Date().toDateString();
            const todayLogs = med.adherenceLogs.filter((l) => new Date(l.date).toDateString() === today);
            const takenToday = todayLogs.filter((l) => l.status === 'taken').length;

            return (
              <div key={med.id} className={`bg-white border rounded-2xl p-5 hover:border-blue-200 shadow-sm transition-all ${med.isCritical ? 'border-red-200 bg-red-50/20' : 'border-gray-200'
                }`}>
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: (med.color || '#06b6d4') + '20', border: `1px solid ${med.color || '#06b6d4'}40` }}>
                      <Pill className="w-5 h-5" style={{ color: med.color || '#06b6d4' }} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-gray-900 font-bold">{med.medicineName}</p>
                        {med.isCritical && (
                          <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-600 border border-red-200 text-[10px] font-bold animate-pulse">CRITICAL</span>
                        )}
                      </div>
                      <p className="text-gray-500 text-xs font-semibold">{med.dosage}</p>
                      {isDoctor && <p className="text-blue-600 font-semibold text-xs mt-0.5">Patient: {getPatientName(med.patientId)}</p>}
                    </div>
                  </div>
                  <RiskBadge level={med.riskLevel} score={med.riskScore} size="sm" />
                </div>

                {/* Stats */}
                <div className="grid grid-cols-4 gap-2 mb-4">
                  <div className="col-span-1 flex justify-center">
                    <ProgressRing percent={risk.overallAdherence} size={54} strokeWidth={5} />
                  </div>
                  <div className="col-span-3 grid grid-cols-3 gap-2">
                    <div className="p-2 rounded-xl bg-gray-50 border border-gray-100 text-center">
                      <p className={`font-bold text-sm ${refill.daysLeft <= 3 ? 'text-red-600' : refill.daysLeft <= 7 ? 'text-yellow-600' : 'text-gray-900'}`}>
                        {refill.daysLeft}d
                      </p>
                      <p className="text-gray-500 font-semibold text-[10px]">Supply</p>
                    </div>
                    <div className="p-2 rounded-xl bg-gray-50 border border-gray-100 text-center">
                      <p className="text-gray-900 font-bold text-sm">{risk.consecutiveMissed}</p>
                      <p className="text-gray-500 font-semibold text-[10px]">Streak</p>
                    </div>
                    <div className="p-2 rounded-xl bg-gray-50 border border-gray-100 text-center">
                      <p className="text-gray-900 font-bold text-sm">{takenToday}</p>
                      <p className="text-gray-500 font-semibold text-[10px]">Today</p>
                    </div>
                  </div>
                </div>

                {/* Schedule */}
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {med.schedule.map((s) => (
                    <span key={s.time} className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gray-50 border border-gray-100 text-gray-500 font-bold text-[10px]">
                      <Clock className="w-2.5 h-2.5" />
                      {s.time} {s.label && `· ${s.label}`}
                    </span>
                  ))}
                </div>

                {/* Refill Warning */}
                {refill.needsRefill && (
                  <div className={`mb-3 px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 ${refill.urgencyLevel === 'critical'
                      ? 'bg-red-50 border-red-200 text-red-700'
                      : 'bg-yellow-50 border-yellow-200 text-yellow-700'
                    }`}>
                    <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                    Refill needed: {refill.daysLeft} days left ({refill.tabletsLeft} tablets remaining)
                  </div>
                )}

                {/* Doctor Actions */}
                {isDoctor && !med.isCritical && (
                  <button
                    onClick={() => triggerEscalation(med.id, 'Manual escalation triggered by doctor', 'manual')}
                    className="w-full py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-bold hover:bg-red-100 transition-all flex items-center justify-center gap-2"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Trigger Escalation
                  </button>
                )}
                {isDoctor && med.isCritical && (
                  <div className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-red-50 border border-red-200">
                    <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
                    <span className="text-red-700 text-xs font-bold">Escalation Active · SMS Sent</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <Pill className="w-16 h-16 mb-4 text-emerald-400 opacity-20" />
            <p className="font-bold text-gray-700 text-lg">No medications found</p>
            <p className="text-sm mt-1 font-medium">{isDoctor ? 'Add a medication to get started' : 'Your doctor will assign medications'}</p>
          </div>
        )}
      </div>

      {showAddModal && <AddMedicationModal onClose={() => setShowAddModal(false)} />}
    </AppLayout>
  );
}