import React, { useMemo, useState } from 'react';
import { Users, Search, Filter, Eye, AlertTriangle, Pill, TrendingUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import AppLayout from '../layouts/AppLayout';
import { SectionHeader, ProgressRing } from '../components/common/UIComponents';
import RiskBadge from '../components/common/UIComponents';
import { calculateRisk } from '../services/riskService';

export default function PatientsPage() {
  const { getAllPatients, medications } = useApp();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'critical' | 'high' | 'medium' | 'low'>('all');

  const patients = getAllPatients();

  const patientData = useMemo(() => {
    return patients.map((patient) => {
      const meds = medications.filter((m) => m.patientId === patient.id);
      const allLogs = meds.flatMap((m) => m.adherenceLogs);
      const taken = allLogs.filter((l) => l.status === 'taken').length;
      const adherence = allLogs.length > 0 ? (taken / allLogs.length) * 100 : 0;
      const hasCritical = meds.some((m) => m.isCritical);
      const maxRisk = meds.reduce((max, m) => {
        const levels = { low: 0, medium: 1, high: 2 };
        return levels[m.riskLevel] > levels[max] ? m.riskLevel : max;
      }, 'low' as 'low' | 'medium' | 'high');
      const avgRiskScore = meds.length > 0 ? meds.reduce((sum, m) => sum + m.riskScore, 0) / meds.length : 0;
      return { patient, meds, adherence, hasCritical, maxRisk, avgRiskScore };
    });
  }, [patients, medications]);

  const filtered = patientData.filter(({ patient, hasCritical, maxRisk }) => {
    const matchSearch = patient.name.toLowerCase().includes(search.toLowerCase()) ||
      patient.email.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || (filter === 'critical' && hasCritical) || filter === maxRisk;
    return matchSearch && matchFilter;
  });

  return (
    <AppLayout>
      <div className="space-y-6">
        <SectionHeader title="Patient Management" subtitle={`${patients.length} patients enrolled`} />

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patients..."
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 shadow-sm transition-all"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {(['all', 'critical', 'high', 'medium', 'low'] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-xl text-xs font-medium border transition-all capitalize ${filter === f
                    ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                    : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300 hover:text-gray-900'
                  }`}>
                {f === 'all' ? 'All' : f === 'critical' ? '🚨 Critical' : f === 'high' ? '🔴 High' : f === 'medium' ? '🟡 Medium' : '🟢 Low'}
              </button>
            ))}
          </div>
        </div>

        {/* Patient Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(({ patient, meds, adherence, hasCritical, maxRisk, avgRiskScore }) => (
            <div key={patient.id} className={`bg-white border rounded-2xl p-5 hover:border-blue-200 shadow-sm transition-all ${hasCritical ? 'border-red-200 bg-red-50/10' : 'border-gray-200'
              }`}>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 font-bold border border-blue-100">
                    {patient.name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-gray-900 font-bold">{patient.name}</p>
                    <p className="text-gray-500 text-xs font-medium">{patient.email}</p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <RiskBadge level={maxRisk} size="sm" />
                  {hasCritical && <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-50 text-red-600 border border-red-200 font-bold">CRITICAL</span>}
                </div>
              </div>

              <div className="flex items-center gap-4 mb-4">
                <ProgressRing percent={adherence} size={56} strokeWidth={5} />
                <div>
                  <p className="text-gray-900 font-bold">{adherence.toFixed(0)}%</p>
                  <p className="text-gray-500 text-xs font-medium">Adherence</p>
                  <p className="text-gray-500 text-xs font-semibold">Risk Score: {avgRiskScore.toFixed(1)}</p>
                </div>
                <div className="ml-auto text-right">
                  <p className="text-gray-900 font-bold">{meds.length}</p>
                  <p className="text-gray-500 text-xs font-medium">Medications</p>
                </div>
              </div>

              {/* Emergency Contact */}
              {patient.emergencyContactName && (
                <div className="mb-3 p-2.5 rounded-xl bg-red-50/50 border border-red-100">
                  <p className="text-red-700 text-xs font-bold">Emergency: <span className="text-red-800">{patient.emergencyContactName}</span></p>
                  {patient.emergencyContactPhone && <p className="text-red-600 text-xs font-medium">{patient.emergencyContactPhone}</p>}
                </div>
              )}

              {/* Medications List */}
              <div className="space-y-1.5">
                {meds.slice(0, 2).map((med) => (
                  <div key={med.id} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-gray-50 border border-gray-100">
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: med.color || '#3b82f6' }} />
                    <p className="text-gray-700 text-xs font-bold flex-1 truncate">{med.medicineName}</p>
                    <RiskBadge level={med.riskLevel} size="sm" />
                  </div>
                ))}
                {meds.length > 2 && (
                  <p className="text-gray-500 text-xs font-semibold text-center py-1">+{meds.length - 2} more medications</p>
                )}
              </div>
            </div>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <Users className="w-16 h-16 mb-4 text-blue-600 opacity-20" />
            <p className="font-bold text-gray-700 text-lg">No patients found</p>
            <p className="text-sm mt-1 font-medium">Try adjusting your search or filter</p>
          </div>
        )}
      </div>
    </AppLayout>
  );
}