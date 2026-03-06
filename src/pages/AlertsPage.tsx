import React from 'react';
import { AlertTriangle, CheckCircle, X, Clock, MessageSquare } from 'lucide-react';
import { useApp } from '../context/AppContext';
import AppLayout from '../layouts/AppLayout';
import { SectionHeader } from '../components/common/UIComponents';

export default function AlertsPage() {
  const { notifications, dismissNotification, markNotificationRead } = useApp();

  const escalations = notifications.filter((n) => n.type === 'escalation');
  const refills = notifications.filter((n) => n.type === 'refill');

  const typeConfig = {
    escalation: { icon: AlertTriangle, color: 'text-red-700 bg-red-50 border-red-200' },
    refill: { icon: MessageSquare, color: 'text-yellow-700 bg-yellow-50 border-yellow-200' },
    reminder: { icon: Clock, color: 'text-blue-700 bg-blue-50 border-blue-200' },
    info: { icon: CheckCircle, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <SectionHeader
          title="Escalation & Alerts"
          subtitle={`${notifications.filter((n) => !n.read).length} unread alerts`}
        />

        {/* Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Alerts', value: notifications.length, color: 'text-gray-900' },
            { label: 'Unread', value: notifications.filter((n) => !n.read).length, color: 'text-blue-600' },
            { label: 'Escalations', value: escalations.length, color: 'text-red-600' },
            { label: 'Refill Alerts', value: refills.length, color: 'text-yellow-600' },
          ].map((item) => (
            <div key={item.label} className="bg-white border border-gray-200 rounded-xl p-4 text-center shadow-sm">
              <p className={`text-2xl font-bold ${item.color}`}>{item.value}</p>
              <p className="text-gray-500 font-medium text-xs mt-1">{item.label}</p>
            </div>
          ))}
        </div>

        {/* All Notifications */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-gray-500">
              <CheckCircle className="w-16 h-16 mb-4 opacity-30 text-emerald-500" />
              <p className="font-bold text-gray-700">All clear!</p>
              <p className="text-sm font-medium">No alerts at this time</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {notifications.map((notif) => {
                const config = typeConfig[notif.type] || typeConfig.info;
                return (
                  <div key={notif.id} className={`flex items-start gap-4 p-5 ${!notif.read ? 'bg-blue-50/50' : ''} hover:bg-gray-50 transition-all`}>
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${config.color}`}>
                      <config.icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-gray-900 font-bold text-sm">{notif.title}</p>
                        {!notif.read && (
                          <span className="w-2 h-2 rounded-full bg-blue-600 flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-gray-600 font-medium text-xs">{notif.message}</p>
                      <p className="text-gray-400 text-[10px] font-semibold mt-1">
                        {new Date(notif.timestamp).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {!notif.read && (
                        <button onClick={() => markNotificationRead(notif.id)}
                          className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition-all text-xs font-bold">
                          ✓
                        </button>
                      )}
                      <button onClick={() => dismissNotification(notif.id)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}