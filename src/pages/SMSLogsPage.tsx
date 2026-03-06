import React from 'react';
import { MessageSquare, CheckCircle, AlertTriangle, Bell } from 'lucide-react';
import { useApp } from '../context/AppContext';
import AppLayout from '../layouts/AppLayout';
import { SectionHeader } from '../components/common/UIComponents';

export default function SMSLogsPage() {
  const { smsLogs } = useApp();

  const typeConfig = {
    escalation: { icon: AlertTriangle, color: 'text-red-700 bg-red-50 border-red-200', label: 'ESCALATION' },
    refill: { icon: Bell, color: 'text-yellow-700 bg-yellow-50 border-yellow-200', label: 'REFILL' },
    reminder: { icon: Bell, color: 'text-blue-700 bg-blue-50 border-blue-200', label: 'REMINDER' },
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <SectionHeader
          title="SMS Simulation Logs"
          subtitle={`${smsLogs.length} messages sent via SMS service layer`}
        />

        <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-sm shadow-sm">
          <p className="font-bold mb-1">📱 SMS Service Layer</p>
          <p className="text-xs text-blue-700/80 font-medium">
            MedGuard AI uses an abstracted SMS service that logs all outbound messages. In production,
            this connects to Twilio/AWS SNS. These are simulated deliveries for demonstration.
          </p>
        </div>

        {smsLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400 bg-white border border-gray-200 rounded-2xl shadow-sm">
            <MessageSquare className="w-16 h-16 mb-4 opacity-20 text-blue-600" />
            <p className="font-bold text-gray-700">No SMS logs yet</p>
            <p className="text-sm mt-1 font-medium">Messages will appear when escalations are triggered</p>
          </div>
        ) : (
          <div className="space-y-3">
            {smsLogs.map((log) => {
              const config = typeConfig[log.type] || typeConfig.reminder;
              return (
                <div key={log.id} className="bg-white border border-gray-200 rounded-2xl p-5 hover:border-blue-200 shadow-sm transition-all">
                  <div className="flex items-start gap-4">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${config.color}`}>
                      <config.icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1 flex-wrap">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${config.color}`}>
                          {config.label}
                        </span>
                        <span className="text-gray-500 font-semibold text-xs">To: {log.to}</span>
                        <span className={`ml-auto flex items-center gap-1 font-bold text-xs ${log.delivered ? 'text-emerald-600' : 'text-red-600'}`}>
                          {log.delivered ? <CheckCircle className="w-3 h-3 text-emerald-500" /> : '✗'}
                          {log.delivered ? 'Delivered' : 'Failed'}
                        </span>
                      </div>
                      <p className="text-gray-700 font-medium text-sm leading-relaxed">{log.message}</p>
                      <p className="text-gray-400 font-semibold text-[10px] mt-2">
                        {new Date(log.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}