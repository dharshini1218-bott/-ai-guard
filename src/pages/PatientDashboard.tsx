import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Pill, CheckCircle, Clock, AlertTriangle, Activity,
  RefreshCw, Zap, Bell, ShoppingCart, FileText,
  Droplets, Heart, Weight, Ruler, ClipboardList, X, MessageCircle
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer
} from 'recharts';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { calculateRisk } from '../services/riskService';
import { calculateRefillStatus } from '../services/refillService';
import AppLayout from '../layouts/AppLayout';
import { StatCard, SectionHeader, AlertBanner, ProgressRing } from '../components/common/UIComponents';
import RiskBadge from '../components/common/UIComponents';

function PurchaseModal({ onClose }: { onClose: () => void }) {
  const pharmacies = [
    { name: 'MedPlus Pharmacy', url: 'https://www.medplusmart.com', icon: '💊', desc: 'India\'s largest pharmacy chain' },
    { name: 'NetMeds', url: 'https://www.netmeds.com', icon: '🏥', desc: 'Online medicine delivery' },
    { name: 'PharmEasy', url: 'https://www.pharmeasy.in', icon: '🚚', desc: 'Fast delivery pharmacy' },
    { name: 'Apollo Pharmacy', url: 'https://www.apollopharmacy.in', icon: '🔵', desc: 'Trusted healthcare brand' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl shadow-xl">
        <div className="flex items-center justify-between p-6 border-b border-gray-100 bg-gray-50/50 rounded-t-2xl">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center border border-blue-100">
              <ShoppingCart className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-gray-900 font-bold">Purchase Medication</h2>
              <p className="text-gray-500 text-xs">Choose your preferred pharmacy</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition-all">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 space-y-3">
          {pharmacies.map((pharmacy) => (
            <a
              key={pharmacy.name}
              href={pharmacy.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 p-4 rounded-xl bg-white border border-gray-200 hover:border-blue-300 hover:bg-blue-50 hover:shadow-sm transition-all group"
            >
              <span className="text-2xl">{pharmacy.icon}</span>
              <div className="flex-1">
                <p className="text-gray-900 font-bold text-sm group-hover:text-blue-600 transition-colors">{pharmacy.name}</p>
                <p className="text-gray-500 text-xs">{pharmacy.desc}</p>
              </div>
              <span className="text-blue-600 font-semibold text-xs opacity-0 group-hover:opacity-100 transition-opacity">Visit →</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function PatientDashboard() {
  const { medications, logAdherence, notifications } = useApp();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [loggingMed, setLoggingMed] = useState<string | null>(null);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'schedule' | 'history' | 'records'>('schedule');

  const myMeds = useMemo(
    () => medications.filter((m) => m.patientId === currentUser?.id),
    [medications, currentUser]
  );

  // Patient-specific notifications (low adherence warnings)
  const patientNotifications = useMemo(() => {
    return notifications.filter(
      (n) => n.patientId === currentUser?.id && !n.read && n.type === 'reminder'
    );
  }, [notifications, currentUser]);

  // ── Stats ──────────────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const today = new Date().toDateString();
    const todayLogs = myMeds.flatMap((m) => m.adherenceLogs).filter(
      (l) => new Date(l.date).toDateString() === today
    );
    const takenToday = todayLogs.filter((l) => l.status === 'taken').length;
    const missedToday = todayLogs.filter((l) => l.status === 'missed').length;

    const allLogs = myMeds.flatMap((m) => m.adherenceLogs);
    const totalTaken = allLogs.filter((l) => l.status === 'taken').length;
    const adherencePercent = allLogs.length > 0 ? Math.round((totalTaken / allLogs.length) * 100) : 0;

    // Streak: consecutive days with full adherence
    let streak = 0;
    const dayMap: Record<string, { taken: number; total: number }> = {};
    allLogs.forEach((l) => {
      const d = new Date(l.date).toDateString();
      if (!dayMap[d]) dayMap[d] = { taken: 0, total: 0 };
      dayMap[d].total++;
      if (l.status === 'taken') dayMap[d].taken++;
    });
    const sortedDays = Object.keys(dayMap).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
    for (const day of sortedDays) {
      if (dayMap[day].taken === dayMap[day].total && dayMap[day].total > 0) streak++;
      else break;
    }

    const criticalMeds = myMeds.filter((m) => m.isCritical).length;
    return { totalMedications: myMeds.length, takenToday, missedToday, adherencePercent, streak, criticalMeds };
  }, [myMeds]);

  // ── 14-day Adherence Chart ─────────────────────────────────────────────────
  const adherenceData = useMemo(() => {
    return Array.from({ length: 14 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (13 - i));
      const dateStr = date.toDateString();
      const dayLogs = myMeds.flatMap((m) => m.adherenceLogs).filter(
        (l) => new Date(l.date).toDateString() === dateStr
      );
      const taken = dayLogs.filter((l) => l.status === 'taken').length;
      const total = dayLogs.length;
      const adherence = total > 0 ? Math.round((taken / total) * 100) : 0;
      return {
        date: date.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
        adherence,
        taken,
        missed: total - taken,
      };
    });
  }, [myMeds]);

  // ── Today's Schedule ───────────────────────────────────────────────────────
  const todaySchedule = useMemo(() => {
    const today = new Date().toDateString();
    return myMeds.flatMap((med) =>
      med.schedule.map((sched) => {
        const todayLog = med.adherenceLogs.find(
          (l) => new Date(l.date).toDateString() === today && l.schedule === sched.time
        );
        return { med, sched, status: todayLog?.status || 'pending' };
      })
    ).sort((a, b) => {
      const order: Record<string, number> = { morning: 0, afternoon: 1, evening: 2, night: 3, custom: 4 };
      return (order[a.sched.time] || 0) - (order[b.sched.time] || 0);
    });
  }, [myMeds]);

  // ── Full Medication History ─────────────────────────────────────────────────
  const medicationHistory = useMemo(() => {
    const allEntries = myMeds.flatMap((med) =>
      med.adherenceLogs.map((log) => ({
        logId: log.id,
        date: log.date,
        medicineName: med.medicineName,
        status: log.status,
        schedule: log.schedule,
        color: med.color,
      }))
    );
    return allEntries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 50);
  }, [myMeds]);

  // ── Refill Alerts ──────────────────────────────────────────────────────────
  const refillAlerts = useMemo(() => {
    return myMeds
      .map((med) => ({ med, refill: calculateRefillStatus(med) }))
      .filter(({ refill }) => refill.needsRefill);
  }, [myMeds]);

  const handleLog = async (medicationId: string, schedule: string, status: 'taken' | 'missed') => {
    setLoggingMed(`${medicationId}-${schedule}`);
    logAdherence(medicationId, schedule, status);
    setTimeout(() => setLoggingMed(null), 500);
  };

  const scheduleIcons: Record<string, string> = {
    morning: '🌅',
    afternoon: '☀️',
    evening: '🌆',
    night: '🌙',
    custom: '⏰',
  };

  const adherenceColor =
    stats.adherencePercent >= 80
      ? 'text-emerald-400'
      : stats.adherencePercent >= 60
        ? 'text-yellow-400'
        : 'text-red-400';

  const isHighRisk = stats.adherencePercent < 70 && myMeds.flatMap((m) => m.adherenceLogs).length >= 2;

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Your Health Dashboard, <span className="text-blue-600">{currentUser?.name?.split(' ')[0]}</span>
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {/* Chat with Doctor button */}
            <button
              onClick={() => navigate('/patient-chat')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-bold shadow-sm hover:bg-emerald-700 transition-all"
            >
              <MessageCircle className="w-4 h-4" />
              Chat with Doctor
            </button>

            {/* Purchase Medication button */}
            <button
              onClick={() => setShowPurchaseModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold shadow-sm hover:bg-blue-700 transition-all"
            >
              <ShoppingCart className="w-4 h-4" />
              Purchase Medication
            </button>
          </div>
        </div>

        {/* High Risk Alert Banner */}
        {isHighRisk && (
          <AlertBanner
            type="critical"
            title="⚠️ Low Adherence Warning"
            message={`Your current medication adherence is ${stats.adherencePercent}%, which is below the recommended 70%. Please take your medications as prescribed.`}
          />
        )}

        {/* Patient-specific low-adherence notifications */}
        {patientNotifications.map((notif) => (
          <AlertBanner
            key={notif.id}
            type="warning"
            title={notif.title}
            message={notif.message}
          />
        ))}

        {/* Critical Alerts */}
        {myMeds.filter((m) => m.isCritical).map((med) => (
          <AlertBanner
            key={med.id}
            type="critical"
            title={`⚠️ Critical Alert: ${med.medicineName}`}
            message={`Your medication adherence needs immediate attention. ${med.escalationHistory.at(-1)?.reason || ''}`}
          />
        ))}

        {/* Refill Alerts */}
        {refillAlerts.map(({ med, refill }) => (
          <AlertBanner
            key={med.id}
            type="warning"
            title={`💊 Refill Alert: ${med.medicineName}`}
            message={`Only ${refill.daysLeft} day(s) of supply remaining. ${refill.tabletsLeft} tablets left.`}
          />
        ))}

        {/* Stat Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard title="Medications" value={stats.totalMedications} icon={Pill} color="blue" />
          <StatCard title="Taken Today" value={stats.takenToday} icon={CheckCircle} color="emerald" />
          <StatCard title="Missed Today" value={stats.missedToday} icon={AlertTriangle} color="red" />
          <StatCard title="Adherence" value={`${stats.adherencePercent}%`} icon={Activity} color="cyan" />
          <StatCard title="Day Streak" value={`${stats.streak}d`} icon={Zap} color="yellow" subtitle="Consecutive" />
          <StatCard title="Critical" value={stats.criticalMeds} icon={Bell} color="rose" />
        </div>

        {/* Adherence Progress Visualization */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <SectionHeader title="14-Day Adherence Progress" subtitle="Your medication tracking history" />
          {/* Progress Bar Summary */}
          <div className="mb-4 flex items-center gap-4">
            <div className="flex-1 h-3 rounded-full bg-gray-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ${stats.adherencePercent >= 80
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                  : stats.adherencePercent >= 60
                    ? 'bg-gradient-to-r from-yellow-500 to-amber-500'
                    : 'bg-gradient-to-r from-red-500 to-rose-500'
                  }`}
                style={{ width: `${stats.adherencePercent}%` }}
              />
            </div>
            <span className={`text-lg font-bold ${adherenceColor}`}>{stats.adherencePercent}%</span>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={adherenceData} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
              <defs>
                <linearGradient id="adherenceGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 10 }} dy={10} />
              <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 10 }} unit="%" />
              <Tooltip
                formatter={(val) => [`${val}%`, 'Adherence']}
                contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)', borderRadius: '12px', color: '#1e293b' }}
              />
              <Area type="monotone" dataKey="adherence" stroke="#3b82f6" strokeWidth={2} fill="url(#adherenceGrad)" />
            </AreaChart>
          </ResponsiveContainer>
          {/* Legend */}
          <div className="flex items-center justify-center gap-6 mt-4 text-xs font-medium text-gray-500">
            <span className="flex items-center gap-1.5"><span className="w-3 h-1 rounded-full bg-emerald-500 inline-block"></span> ≥80% Great</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-1 rounded-full bg-yellow-500 inline-block"></span> 60–79% Fair</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-1 rounded-full bg-red-500 inline-block"></span> &lt;60% Poor</span>
          </div>
        </div>

        {/* Main Content with Tabs */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden mb-8">
          {/* Tab Bar */}
          <div className="flex border-b border-gray-100 bg-gray-50/50">
            {([
              { key: 'schedule', label: "Today's Schedule", icon: Clock },
              { key: 'history', label: 'Medication History', icon: ClipboardList },
              { key: 'records', label: 'Medical Records', icon: FileText },
            ] as { key: typeof activeTab; label: string; icon: React.ElementType }[]).map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`flex items-center gap-2 px-5 py-4 text-sm font-bold transition-all border-b-2 -mb-px ${activeTab === key
                  ? 'text-blue-600 border-blue-600 bg-white'
                  : 'text-gray-500 border-transparent hover:text-gray-900 hover:bg-gray-100/50'
                  }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>

          <div className="p-6">
            {/* ── Tab: Today's Schedule ── */}
            {activeTab === 'schedule' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-3">
                  {todaySchedule.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                      <Pill className="w-12 h-12 mb-3 text-emerald-400 opacity-60" />
                      <p className="font-bold text-gray-700">No medications scheduled</p>
                      <p className="text-sm mt-1">Your doctor hasn't assigned any medications yet</p>
                    </div>
                  ) : (
                    todaySchedule.map(({ med, sched, status }, idx) => {
                      const isLogging = loggingMed === `${med.id}-${sched.time}`;
                      return (
                        <div key={idx} className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${status === 'taken'
                          ? 'bg-emerald-50/50 border-emerald-200'
                          : status === 'missed'
                            ? 'bg-red-50/50 border-red-200'
                            : 'bg-white border-gray-100 hover:border-blue-200 hover:shadow-sm'
                          }`}>
                          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0 bg-gray-50 border border-gray-100">
                            {scheduleIcons[sched.time] || '💊'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-0.5">
                              <p className="text-gray-900 font-bold text-sm truncate">{med.medicineName}</p>
                              <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: med.color || '#06b6d4' }} />
                            </div>
                            <p className="text-gray-500 font-medium text-xs">{med.dosage} · {sched.label || sched.time}</p>
                            {med.description && (
                              <p className="text-gray-400 text-[10px] mt-0.5 truncate">{med.description}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            {status === 'taken' ? (
                              <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                                <CheckCircle className="w-3.5 h-3.5" /> Taken
                              </span>
                            ) : status === 'missed' ? (
                              <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 text-red-700 text-xs font-bold border border-red-200">
                                ✗ Missed
                              </span>
                            ) : (
                              <div className="flex gap-1.5">
                                <button
                                  onClick={() => handleLog(med.id, sched.time, 'taken')}
                                  disabled={isLogging}
                                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-sm hover:bg-emerald-700 transition-all disabled:opacity-50"
                                >
                                  {isLogging ? <RefreshCw className="w-3 h-3 animate-spin" /> : <CheckCircle className="w-3 h-3" />}
                                  Mark Taken
                                </button>
                                <button
                                  onClick={() => handleLog(med.id, sched.time, 'missed')}
                                  disabled={isLogging}
                                  className="px-2 py-1.5 rounded-xl bg-gray-100 border border-gray-200 text-gray-600 font-semibold text-xs hover:bg-gray-200 hover:text-gray-900 transition-all disabled:opacity-50"
                                >
                                  Skip
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* AI Insight + Overall Adherence */}
                <div className="space-y-4">
                  <div className="bg-white border border-gray-200 rounded-2xl p-5 text-center shadow-sm">
                    <p className="text-gray-500 text-sm font-bold mb-4">Overall Adherence</p>
                    <div className="flex justify-center">
                      <ProgressRing percent={stats.adherencePercent} size={120} strokeWidth={12}>
                        <div className="text-center">
                          <p className={`text-2xl font-bold ${adherenceColor}`}>{stats.adherencePercent}%</p>
                          <p className="text-gray-400 text-[10px] font-medium">adherence</p>
                        </div>
                      </ProgressRing>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <div className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-100">
                        <p className="text-emerald-600 font-bold text-lg">{stats.takenToday}</p>
                        <p className="text-gray-500 font-semibold text-xs">Today's Taken</p>
                      </div>
                      <div className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-100">
                        <p className="text-red-600 font-bold text-lg">{stats.missedToday}</p>
                        <p className="text-gray-500 font-semibold text-xs">Today's Missed</p>
                      </div>
                    </div>
                  </div>

                  {/* AI Insight Panel */}
                  <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl p-5 shadow-sm">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-6 h-6 rounded-lg bg-blue-600 flex items-center justify-center shadow-sm">
                        <Zap className="w-3.5 h-3.5 text-white" />
                      </div>
                      <span className="text-sm font-bold text-blue-900">AI Insight</span>
                      <span className="ml-auto text-[10px] text-blue-700 bg-blue-100 font-bold px-2 py-0.5 rounded-full border border-blue-200">LIVE</span>
                    </div>
                    <div className="space-y-2">
                      {myMeds.length === 0 ? (
                        <p className="text-gray-500 font-medium text-xs">No medications to analyze yet.</p>
                      ) : (
                        myMeds.slice(0, 3).map((med) => {
                          const risk = calculateRisk(med);
                          return (
                            <div key={med.id} className="p-2.5 rounded-xl bg-white/60 border border-white/80 shadow-sm backdrop-blur-sm">
                              <div className="flex items-center justify-between mb-1">
                                <p className="text-gray-800 text-xs font-bold truncate">{med.medicineName}</p>
                                <RiskBadge level={med.riskLevel} size="sm" />
                              </div>
                              <p className="text-gray-500 font-semibold text-[10px]">
                                {risk.consecutiveMissed > 0
                                  ? `⚠️ ${risk.consecutiveMissed} consecutive missed dose${risk.consecutiveMissed > 1 ? 's' : ''}`
                                  : `✅ Adherence: ${risk.overallAdherence.toFixed(0)}%`}
                              </p>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── Tab: Medication History ── */}
            {activeTab === 'history' && (
              <div>
                {medicationHistory.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                    <ClipboardList className="w-12 h-12 mb-3 text-blue-400 opacity-60" />
                    <p className="font-bold text-gray-700">No history yet</p>
                    <p className="text-sm mt-1">Start marking medications to track history</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    {/* Table Header */}
                    <div className="grid grid-cols-12 gap-3 px-4 py-2 rounded-xl bg-gray-50 mb-2 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                      <div className="col-span-3">Date</div>
                      <div className="col-span-4">Medicine</div>
                      <div className="col-span-2">Time</div>
                      <div className="col-span-3">Status</div>
                    </div>
                    <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
                      {medicationHistory.map((entry) => {
                        const date = new Date(entry.date);
                        return (
                          <div key={entry.logId} className="grid grid-cols-12 gap-3 items-center px-4 py-3 rounded-xl bg-white border border-gray-100 hover:border-blue-200 transition-all shadow-sm">
                            <div className="col-span-3">
                              <p className="text-gray-900 text-xs font-bold">
                                {date.toLocaleDateString('en', { month: 'short', day: 'numeric', year: '2-digit' })}
                              </p>
                              <p className="text-gray-500 text-[10px] font-semibold">
                                {date.toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                            <div className="col-span-4">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: entry.color || '#06b6d4' }} />
                                <p className="text-gray-900 text-xs font-bold truncate">{entry.medicineName}</p>
                              </div>
                            </div>
                            <div className="col-span-2">
                              <span className="text-gray-500 text-xs font-semibold capitalize">{entry.schedule}</span>
                            </div>
                            <div className="col-span-3">
                              {entry.status === 'taken' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                                  <CheckCircle className="w-3 h-3" /> Taken
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[10px] font-bold">
                                  ✗ Missed
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── Tab: Medical Records ── */}
            {activeTab === 'records' && (
              <div>
                {!currentUser?.sugarLevel && !currentUser?.bloodPressure && !currentUser?.weight && !currentUser?.height && !currentUser?.doctorNotes ? (
                  <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                    <FileText className="w-12 h-12 mb-3 text-purple-400 opacity-60" />
                    <p className="font-bold text-gray-700">No medical records yet</p>
                    <p className="text-sm mt-1">Your doctor will update your records during your appointment</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Patient Info Header */}
                    <div className="flex items-center gap-4 p-4 rounded-xl bg-blue-50/50 border border-blue-100">
                      <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-lg shadow-sm">
                        {currentUser?.name?.charAt(0)}
                      </div>
                      <div>
                        <p className="text-gray-900 font-bold">{currentUser?.name}</p>
                        <p className="text-gray-500 text-sm font-semibold">
                          {currentUser?.age && `Age: ${currentUser.age}`}
                          {currentUser?.dateOfBirth && ` · DOB: ${new Date(currentUser.dateOfBirth).toLocaleDateString('en', { month: 'long', day: 'numeric', year: 'numeric' })}`}
                        </p>
                      </div>
                    </div>

                    {/* Vital Stats Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {currentUser?.sugarLevel && (
                        <div className="p-4 rounded-xl bg-amber-50 border border-amber-100 shadow-sm">
                          <div className="flex items-center gap-2 mb-2">
                            <Droplets className="w-4 h-4 text-amber-600" />
                            <span className="text-amber-700 text-xs font-bold">Sugar Level</span>
                          </div>
                          <p className="text-gray-900 font-bold text-lg">{currentUser.sugarLevel}</p>
                        </div>
                      )}
                      {currentUser?.bloodPressure && (
                        <div className="p-4 rounded-xl bg-rose-50 border border-rose-100 shadow-sm">
                          <div className="flex items-center gap-2 mb-2">
                            <Heart className="w-4 h-4 text-rose-600" />
                            <span className="text-rose-700 text-xs font-bold">Blood Pressure</span>
                          </div>
                          <p className="text-gray-900 font-bold text-lg">{currentUser.bloodPressure}</p>
                        </div>
                      )}
                      {currentUser?.weight && (
                        <div className="p-4 rounded-xl bg-blue-50 border border-blue-100 shadow-sm">
                          <div className="flex items-center gap-2 mb-2">
                            <Weight className="w-4 h-4 text-blue-600" />
                            <span className="text-blue-700 text-xs font-bold">Weight</span>
                          </div>
                          <p className="text-gray-900 font-bold text-lg">{currentUser.weight}</p>
                        </div>
                      )}
                      {currentUser?.height && (
                        <div className="p-4 rounded-xl bg-purple-50 border border-purple-100 shadow-sm">
                          <div className="flex items-center gap-2 mb-2">
                            <Ruler className="w-4 h-4 text-purple-600" />
                            <span className="text-purple-700 text-xs font-bold">Height</span>
                          </div>
                          <p className="text-gray-900 font-bold text-lg">{currentUser.height}</p>
                        </div>
                      )}
                    </div>

                    {/* Doctor Notes */}
                    {currentUser?.doctorNotes && (
                      <div className="p-5 rounded-xl bg-gray-50 border border-gray-100 shadow-sm">
                        <div className="flex items-center gap-2 mb-3">
                          <FileText className="w-4 h-4 text-gray-500" />
                          <span className="text-gray-700 text-sm font-bold">Doctor Notes</span>
                        </div>
                        <p className="text-gray-600 text-sm font-medium leading-relaxed">{currentUser.doctorNotes}</p>
                      </div>
                    )}

                    {/* My Medications Summary */}
                    <div>
                      <p className="text-gray-500 text-sm font-bold mb-3">Active Prescriptions</p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {myMeds.map((med) => {
                          const risk = calculateRisk(med);
                          const refill = calculateRefillStatus(med);
                          return (
                            <div key={med.id} className="flex items-start gap-3 p-3 rounded-xl bg-white border border-gray-100 shadow-sm hover:border-blue-200 transition-all">
                              <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-gray-50 border border-gray-100">
                                <Pill className="w-4 h-4" style={{ color: med.color || '#3b82f6' }} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-gray-900 text-sm font-bold">{med.medicineName}</p>
                                <p className="text-gray-500 font-semibold text-xs">{med.dosage}</p>
                                {med.description && <p className="text-gray-400 font-medium text-[10px] mt-0.5">{med.description}</p>}
                                <div className="flex gap-3 mt-1.5 text-[10px] font-semibold">
                                  <span className="text-gray-500">Adherence: <span className="text-gray-900">{risk.overallAdherence.toFixed(0)}%</span></span>
                                  <span className="text-gray-500">Supply: <span className={refill.daysLeft <= 3 ? 'text-red-600' : 'text-gray-900'}>{refill.daysLeft}d</span></span>
                                </div>
                              </div>
                              <RiskBadge level={med.riskLevel} size="sm" />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {showPurchaseModal && <PurchaseModal onClose={() => setShowPurchaseModal(false)} />}
    </AppLayout>
  );
}