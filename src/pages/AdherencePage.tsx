import React from 'react';
import { Activity, Calendar } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import AppLayout from '../layouts/AppLayout';
import { SectionHeader, ProgressRing } from '../components/common/UIComponents';
import RiskBadge from '../components/common/UIComponents';
import { calculateRisk } from '../services/riskService';

export default function AdherencePage() {
  const { medications } = useApp();
  const { currentUser } = useAuth();

  const myMeds = medications.filter((m) => m.patientId === currentUser?.id);

  const allLogs = myMeds.flatMap((m) =>
    m.adherenceLogs.map((l) => ({ ...l, medName: m.medicineName, color: m.color }))
  ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <AppLayout>
      <div className="space-y-6">
        <SectionHeader
          title="Adherence Log"
          subtitle={`${allLogs.filter((l) => l.status === 'taken').length} doses taken out of ${allLogs.length} total`}
        />

        {/* Per-medication adherence */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {myMeds.map((med) => {
            const risk = calculateRisk(med);
            return (
              <div key={med.id} className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-2 h-10 rounded-full" style={{ backgroundColor: med.color || '#3b82f6' }} />
                  <div>
                    <p className="text-gray-900 font-bold text-sm">{med.medicineName}</p>
                    <p className="text-gray-500 font-semibold text-xs">{med.dosage}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <ProgressRing percent={risk.overallAdherence} size={60} strokeWidth={6} />
                  <div>
                    <p className="text-gray-900 font-bold">{risk.overallAdherence.toFixed(0)}%</p>
                    <p className="text-gray-500 font-semibold text-xs">{risk.takenDoses}/{risk.totalDoses} doses</p>
                    <div className="mt-1">
                      <RiskBadge level={med.riskLevel} size="sm" />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Log History */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="p-5 border-b border-gray-100 bg-gray-50/50">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-gray-400" />
              <h3 className="text-gray-900 font-bold">Full Adherence History</h3>
            </div>
          </div>
          {allLogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <Activity className="w-16 h-16 mb-4 text-blue-600 opacity-20" />
              <p className="font-bold text-gray-700">No adherence logs yet</p>
              <p className="text-sm mt-1 font-medium">Mark medications as taken from your dashboard</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    {['Date', 'Medication', 'Schedule', 'Status', 'Synced'].map((h) => (
                      <th key={h} className="text-left px-5 py-3 text-gray-500 text-xs font-bold uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {allLogs.slice(0, 50).map((log) => (
                    <tr key={log.id} className="border-b border-gray-100 hover:bg-blue-50/50 transition-all">
                      <td className="px-5 py-3 text-gray-600 font-semibold text-xs">{new Date(log.date).toLocaleDateString()}</td>
                      <td className="px-5 py-3">
                        <span className="flex items-center gap-2 text-sm font-bold text-gray-900">
                          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: log.color || '#3b82f6' }} />
                          {log.medName}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-gray-500 font-semibold text-xs capitalize">{log.schedule}</td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-1 rounded-lg text-[10px] font-bold ${log.status === 'taken'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-red-50 text-red-700 border border-red-200'
                          }`}>
                          {log.status === 'taken' ? '✓ Taken' : '✗ Missed'}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`text-[10px] font-bold ${log.synced ? 'text-emerald-600' : 'text-yellow-600'}`}>
                          {log.synced ? '✓ Synced' : '⏳ Pending'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}