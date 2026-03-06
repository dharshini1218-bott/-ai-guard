import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, AlertTriangle, Activity, Pill, Bell,
  AlertCircle, CheckCircle, Plus, ChevronRight, Flame, UserPlus, Phone, MessageCircle, FileText
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend
} from 'recharts';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { calculateRisk } from '../services/riskService';
import { calculateRefillStatus } from '../services/refillService';
import AppLayout from '../layouts/AppLayout';
import { StatCard, SectionHeader, AlertBanner, ProgressRing } from '../components/common/UIComponents';
import RiskBadge from '../components/common/UIComponents';
import AddMedicationModal from '../components/doctor/AddMedicationModal';
import AddPatientModal from '../components/doctor/AddPatientModal';
import NotifyGuardianModal from '../components/doctor/NotifyGuardianModal';

export default function DoctorDashboard() {
  const { medications, getAllPatients, notifications, triggerEscalation } = useApp();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAddPatientModal, setShowAddPatientModal] = useState(false);
  const [selectedPatientForNotify, setSelectedPatientForNotify] = useState<string | null>(null);

  const patients = getAllPatients();
  const doctorMeds = medications.filter((m) => m.doctorId === currentUser?.id || true); // show all in demo

  // ── Stats ──────────────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const totalTaken = doctorMeds.flatMap((m) => m.adherenceLogs).filter((l) => l.status === 'taken').length;
    const totalLogs = doctorMeds.flatMap((m) => m.adherenceLogs).length;
    const avgAdherence = totalLogs > 0 ? Math.round((totalTaken / totalLogs) * 100) : 0;
    const todayEscalations = notifications.filter((n) => n.type === 'escalation' && !n.read).length;

    // High risk: patients with overall adherence < 70%
    const highRiskPatientsList = patients.filter((patient) => {
      const patMeds = medications.filter((m) => m.patientId === patient.id);
      const allLogs = patMeds.flatMap((m) => m.adherenceLogs);
      if (allLogs.length === 0) return false;
      const taken = allLogs.filter((l) => l.status === 'taken').length;
      const adherence = (taken / allLogs.length) * 100;
      return adherence < 70;
    });

    const critical = doctorMeds.filter((m) => m.isCritical).length;
    return {
      totalPatients: patients.length,
      highRiskPatients: highRiskPatientsList.length,
      criticalPatients: critical,
      avgAdherence,
      todayEscalations,
      totalMedications: doctorMeds.length,
    };
  }, [doctorMeds, patients, medications, notifications]);

  // ── Weekly Adherence Chart Data ────────────────────────────────────────────
  const weeklyData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return days.map((day, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      const dateStr = date.toDateString();
      const dayLogs = doctorMeds.flatMap((m) => m.adherenceLogs).filter(
        (l) => new Date(l.date).toDateString() === dateStr
      );
      const taken = dayLogs.filter((l) => l.status === 'taken').length;
      const missed = dayLogs.filter((l) => l.status === 'missed').length;
      const adherence = dayLogs.length > 0 ? Math.round((taken / dayLogs.length) * 100) : 0;
      return { day, taken, missed, adherence };
    });
  }, [doctorMeds]);

  // ── Risk Trend Chart Data ──────────────────────────────────────────────────
  const riskTrendData = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d;
    });
    return days.map((date) => {
      const label = date.toLocaleDateString('en', { weekday: 'short' });
      const meds = doctorMeds;
      const low = meds.filter((m) => m.riskLevel === 'low').length + Math.floor(Math.random() * 2);
      const med = meds.filter((m) => m.riskLevel === 'medium').length;
      const high = meds.filter((m) => m.riskLevel === 'high').length;
      return { date: label, lowRisk: low, mediumRisk: med, highRisk: high };
    });
  }, [doctorMeds]);

  // ── High Risk Patients (< 70% adherence) ─────────────────────────────────
  const highRiskPatients = useMemo(() => {
    return patients
      .map((patient) => {
        const patMeds = medications.filter((m) => m.patientId === patient.id);
        const allLogs = patMeds.flatMap((m) => m.adherenceLogs);
        const taken = allLogs.filter((l) => l.status === 'taken').length;
        const adherence = allLogs.length > 0 ? Math.round((taken / allLogs.length) * 100) : 100;
        return { patient, adherence, medCount: patMeds.length };
      })
      .filter(({ adherence }) => adherence < 70)
      .sort((a, b) => a.adherence - b.adherence);
  }, [patients, medications]);

  // ── Escalation Alerts ─────────────────────────────────────────────────────
  const escalationAlerts = notifications.filter((n) => n.type === 'escalation' && !n.read).slice(0, 3);

  const handleManualEscalation = (medicationId: string) => {
    triggerEscalation(medicationId, 'Manual escalation by doctor', 'manual');
  };

  const getPatientName = (patientId: string) => {
    return patients.find((p) => p.id === patientId)?.name || 'Unknown Patient';
  };

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Page Header */}
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'},{' '}
              <span className="text-blue-600">{currentUser?.name?.split(' ')[0]}</span> 👋
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setShowAddPatientModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold shadow-sm hover:bg-emerald-700 transition-all"
            >
              <UserPlus className="w-4 h-4" />
              Add Patient
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold shadow-sm hover:bg-blue-700 transition-all"
            >
              <Plus className="w-4 h-4" />
              Add Medication
            </button>
          </div>
        </div>

        {/* Alerts & Escalations */}
        {(escalationAlerts.length > 0 || highRiskPatients.length > 0) && (
          <div className="space-y-4">
            {escalationAlerts.map((alert) => (
              <AlertBanner key={alert.id} type="critical" title={alert.title} message={alert.message} />
            ))}

            {/* Feature 8 & 9 – High Risk Alert Panel */}
            {highRiskPatients.map(({ patient }) => (
              <div key={`alert-${patient.id}`} className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-xl border border-red-200 bg-red-50 relative overflow-hidden">
                <div className="flex items-start gap-4 relative z-10">
                  <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0 animate-pulse">
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                  </div>
                  <div>
                    <h3 className="text-red-800 font-bold flex items-center gap-2">
                      ⚠ High Risk Patient: {patient.name}
                    </h3>
                    <p className="text-red-700/80 text-sm mt-0.5 font-medium">
                      Medication adherence critically low. Please take action immediately.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 w-full md:w-auto mt-2 md:mt-0 relative z-10">
                  <button
                    onClick={() => navigate(`/chat/${patient.id}`)}
                    className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-red-600 text-white text-sm font-bold shadow-sm hover:bg-red-700 transition-all"
                  >
                    <MessageCircle className="w-4 h-4" /> Open Chat With Patient
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Stat Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard title="Total Patients" value={stats.totalPatients} icon={Users} color="blue" subtitle="Enrolled" />
          <StatCard title="High Risk" value={stats.highRiskPatients} icon={AlertTriangle} color="red"
            badge={stats.highRiskPatients > 0 ? <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" /> : undefined} />
          <StatCard title="Critical" value={stats.criticalPatients} icon={Flame} color="rose"
            badge={stats.criticalPatients > 0 ? <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse" /> : undefined} />
          <StatCard title="Avg Adherence" value={`${stats.avgAdherence}%`} icon={Activity} color="emerald" />
          <StatCard title="Medications" value={stats.totalMedications} icon={Pill} color="purple" />
          <StatCard title="Alerts Today" value={stats.todayEscalations} icon={Bell} color="yellow"
            badge={stats.todayEscalations > 0 ? <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" /> : undefined} />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Weekly Adherence */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
            <SectionHeader title="Weekly Adherence Analytics" subtitle="Taken vs missed doses this week" />
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={weeklyData} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)', borderRadius: '12px', color: '#1e293b' }} />
                <Legend wrapperStyle={{ fontSize: 11, marginTop: '10px' }} />
                <Bar dataKey="taken" fill="#10b981" radius={[4, 4, 0, 0]} name="Taken" barSize={20} />
                <Bar dataKey="missed" fill="#ef4444" radius={[4, 4, 0, 0]} name="Missed" barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Risk Trend */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
            <SectionHeader title="Risk Level Trend" subtitle="Patient risk distribution over time" />
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={riskTrendData} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)', borderRadius: '12px', color: '#1e293b' }} />
                <Area type="monotone" dataKey="lowRisk" stackId="1" stroke="#10b981" fill="#10b98122" name="Low" strokeWidth={2} />
                <Area type="monotone" dataKey="mediumRisk" stackId="1" stroke="#f59e0b" fill="#f59e0b22" name="Medium" strokeWidth={2} />
                <Area type="monotone" dataKey="highRisk" stackId="1" stroke="#ef4444" fill="#ef444422" name="High" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Feature 4 – Critical Patients Panel */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <SectionHeader
            title="Critical Patients"
            subtitle="Patients requiring immediate interventions"
            action={
              <span className="px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-bold border border-red-200">
                {highRiskPatients.length} Tracking
              </span>
            }
          />
          {highRiskPatients.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-400">
              <CheckCircle className="w-12 h-12 mb-3 text-emerald-400 opacity-60" />
              <p className="font-medium text-gray-700">All patients stable</p>
              <p className="text-sm mt-1">No critical cases at this time</p>
            </div>
          ) : (
            <div className="space-y-3 mt-4">
              {highRiskPatients.map(({ patient, adherence }) => (
                <div key={patient.id} className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-xl border border-gray-100 bg-gray-50 hover:bg-white hover:border-red-200 hover:shadow-sm transition-all">
                  {/* Left: Patient Info */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-red-600 font-bold text-sm flex-shrink-0">
                      {patient.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-gray-900 font-bold text-sm">{patient.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <RiskBadge level="high" size="sm" />
                        <span className="text-xs font-semibold text-gray-500">• {adherence.toFixed(0)}% Adherence</span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex items-center gap-2 w-full md:w-auto mt-2 md:mt-0">
                    <button
                      onClick={() => navigate(`/chat/${patient.id}`)}
                      className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold shadow hover:bg-blue-700 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> Chat
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Patient Adherence Overview */}
        <div className="pb-8">
          <SectionHeader title="Patient Overview" subtitle="Adherence summary with guardian actions" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {patients.slice(0, 6).map((patient) => {
              const patMeds = medications.filter((m) => m.patientId === patient.id);
              const totalLogs = patMeds.flatMap((m) => m.adherenceLogs);
              const taken = totalLogs.filter((l) => l.status === 'taken').length;
              const adherence = totalLogs.length > 0 ? (taken / totalLogs.length) * 100 : 0;
              const hasCritical = patMeds.some((m) => m.isCritical);
              const isHighRisk = adherence < 70 && totalLogs.length > 0;
              const maxRisk = patMeds.reduce((max, m) => {
                const levels = ['low', 'medium', 'high'];
                return levels.indexOf(m.riskLevel) > levels.indexOf(max) ? m.riskLevel : max;
              }, 'low' as 'low' | 'medium' | 'high');

              return (
                <div key={patient.id} className={`bg-white border rounded-2xl p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col ${isHighRisk ? 'border-red-200' : 'border-gray-200'}`}>
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm border border-blue-100">
                        {patient.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-gray-900 font-bold text-sm">{patient.name}</p>
                        <p className="text-gray-500 text-xs">{patMeds.length} medication{patMeds.length !== 1 ? 's' : ''}</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <RiskBadge level={maxRisk} size="sm" />
                      {hasCritical && (
                        <span className="px-1.5 py-0.5 rounded bg-red-500/20 text-red-400 text-[10px] font-bold">CRITICAL</span>
                      )}
                      {isHighRisk && (
                        <span className="px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-400 text-[10px] font-bold animate-pulse">HIGH RISK</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 mb-6 flex-1">
                    <ProgressRing percent={adherence} size={60} strokeWidth={6} />
                    <div>
                      <p className="text-gray-900 font-bold text-lg">{adherence.toFixed(0)}%</p>
                      <p className="text-gray-500 text-xs font-medium">Overall Adherence</p>
                      <p className="text-gray-400 text-xs mt-0.5">{taken} / {totalLogs.length} doses taken</p>
                    </div>
                  </div>
                  
                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => setSelectedPatientForNotify(patient.id)}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold hover:bg-blue-100 transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5" /> Notify Guardian
                    </button>
                    <button
                      onClick={() => navigate(`/medical-record/${patient.id}`)}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold hover:bg-emerald-100 transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5" /> Print Record
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {showAddModal && <AddMedicationModal onClose={() => setShowAddModal(false)} />}
      {showAddPatientModal && <AddPatientModal onClose={() => setShowAddPatientModal(false)} />}
      {selectedPatientForNotify && (
        <NotifyGuardianModal
          patient={patients.find((p) => p.id === selectedPatientForNotify)!}
          onClose={() => setSelectedPatientForNotify(null)}
        />
      )}
    </AppLayout>
  );
}