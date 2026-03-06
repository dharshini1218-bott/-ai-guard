import React from 'react';
import { Activity } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';
import { useApp } from '../context/AppContext';
import AppLayout from '../layouts/AppLayout';
import { SectionHeader } from '../components/common/UIComponents';

export default function AnalyticsPage() {
  const { medications, getAllPatients } = useApp();
  const patients = getAllPatients();

  // Per-patient adherence
  const patientAdherence = patients.map((patient) => {
    const meds = medications.filter((m) => m.patientId === patient.id);
    const allLogs = meds.flatMap((m) => m.adherenceLogs);
    const taken = allLogs.filter((l) => l.status === 'taken').length;
    const adherence = allLogs.length > 0 ? Math.round((taken / allLogs.length) * 100) : 0;
    return { name: patient.name.split(' ')[0], adherence, total: allLogs.length };
  });

  // Risk distribution
  const riskDist = [
    { level: 'Low Risk', count: medications.filter((m) => m.riskLevel === 'low').length, fill: '#10b981' },
    { level: 'Medium Risk', count: medications.filter((m) => m.riskLevel === 'medium').length, fill: '#f59e0b' },
    { level: 'High Risk', count: medications.filter((m) => m.riskLevel === 'high').length, fill: '#ef4444' },
  ];

  // Daily trend last 14 days
  const dailyTrend = Array.from({ length: 14 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (13 - i));
    const dateStr = date.toDateString();
    const allLogs = medications.flatMap((m) => m.adherenceLogs).filter(
      (l) => new Date(l.date).toDateString() === dateStr
    );
    const taken = allLogs.filter((l) => l.status === 'taken').length;
    const adherence = allLogs.length > 0 ? Math.round((taken / allLogs.length) * 100) : 0;
    return {
      date: date.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
      adherence,
      taken,
      missed: allLogs.length - taken,
    };
  });

  return (
    <AppLayout>
      <div className="space-y-8">
        <SectionHeader title="Analytics Dashboard" subtitle="Population-level adherence analytics" />

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-gray-200 shadow-sm rounded-2xl p-6">
            <h3 className="text-gray-900 font-bold mb-4">Patient Adherence Comparison</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={patientAdherence} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }} unit="%" />
                <Tooltip
                  formatter={(val) => [`${val}%`, 'Adherence']}
                  contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', color: '#1e293b', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="adherence" radius={[6, 6, 0, 0]}
                  fill="url(#blueGrad)" />
                <defs>
                  <linearGradient id="blueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#06b6d4" />
                    <stop offset="100%" stopColor="#3b82f6" />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white border border-gray-200 shadow-sm rounded-2xl p-6">
            <h3 className="text-gray-900 font-bold mb-4">Risk Distribution</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={riskDist} margin={{ top: 5, right: 5, bottom: 5, left: -20 }} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }} />
                <YAxis dataKey="level" type="category" tick={{ fill: '#475569', fontSize: 11, fontWeight: 600 }} width={80} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', color: '#1e293b', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                {riskDist.map((item) => (
                  <Bar key={item.level} dataKey="count" fill={item.fill} radius={[0, 6, 6, 0]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 14-Day Trend */}
        <div className="bg-white border border-gray-200 shadow-sm rounded-2xl p-6">
          <h3 className="text-gray-900 font-bold mb-4">14-Day Adherence Trend (All Patients)</h3>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={dailyTrend} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }} />
              <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }} unit="%" />
              <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', color: '#1e293b', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
              <Legend wrapperStyle={{ color: '#475569', fontSize: 12, fontWeight: 600 }} />
              <Line type="monotone" dataKey="adherence" stroke="#06b6d4" strokeWidth={2.5} dot={false} name="Adherence %" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Summary Table */}
        <div className="bg-white border border-gray-200 shadow-sm rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-gray-100 bg-gray-50/50">
            <h3 className="text-gray-900 font-bold">Patient Summary Report</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  {['Patient', 'Medications', 'Adherence', 'Risk Level', 'Critical', 'Last Active'].map((h) => (
                    <th key={h} className="text-left px-5 py-3 text-gray-500 text-xs font-bold uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {patients.map((patient) => {
                  const meds = medications.filter((m) => m.patientId === patient.id);
                  const allLogs = meds.flatMap((m) => m.adherenceLogs);
                  const taken = allLogs.filter((l) => l.status === 'taken').length;
                  const adherence = allLogs.length > 0 ? Math.round((taken / allLogs.length) * 100) : 0;
                  const maxRisk = meds.reduce((max, m) => {
                    const levels = { low: 0, medium: 1, high: 2 };
                    return levels[m.riskLevel as keyof typeof levels] > levels[max as keyof typeof levels] ? m.riskLevel : max;
                  }, 'low' as string);
                  const hasCritical = meds.some((m) => m.isCritical);
                  const lastActive = allLogs.length > 0
                    ? new Date(Math.max(...allLogs.map((l) => new Date(l.date).getTime()))).toLocaleDateString()
                    : 'N/A';
                  return (
                    <tr key={patient.id} className="border-b border-gray-100 hover:bg-blue-50/50 transition-all">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-blue-100 flex items-center justify-center text-blue-700 border border-blue-200 text-xs font-bold">
                            {patient.name.charAt(0)}
                          </div>
                          <span className="text-gray-900 text-sm font-bold">{patient.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-gray-600 font-semibold text-sm">{meds.length}</td>
                      <td className="px-5 py-4">
                        <span className={`text-sm font-bold ${adherence >= 80 ? 'text-emerald-600' : adherence >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>
                          {adherence}%
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`text-xs font-bold capitalize ${maxRisk === 'high' ? 'text-red-600' : maxRisk === 'medium' ? 'text-yellow-600' : 'text-emerald-600'}`}>
                          {maxRisk}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {hasCritical ? (
                          <span className="text-red-600 text-xs font-bold">Yes</span>
                        ) : (
                          <span className="text-gray-400 font-medium text-xs">No</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-gray-500 font-medium text-xs">{lastActive}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}