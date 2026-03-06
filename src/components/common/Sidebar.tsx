import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, Pill, Activity, AlertTriangle,
  MessageSquare, Settings, ChevronRight, Shield, LogOut, Bot, FileText
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NavItem {
  to: string;
  icon: React.ElementType;
  label: string;
  badge?: number;
  color?: string;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { currentUser, isDoctor, logoutUser } = useAuth();
  const { notifications } = useApp();
  const navigate = useNavigate();

  const unreadAlerts = notifications.filter((n) => !n.read && n.type === 'escalation').length;

  const doctorNav: NavItem[] = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', color: 'text-blue-400' },
    { to: '/patients', icon: Users, label: 'Patients', color: 'text-cyan-400' },
    { to: '/medications', icon: Pill, label: 'Medications', color: 'text-purple-400' },
    { to: '/analytics', icon: Activity, label: 'Analytics', color: 'text-emerald-400' },
    { to: '/alerts', icon: AlertTriangle, label: 'Alerts', badge: unreadAlerts, color: 'text-red-400' },
    { to: '/sms-logs', icon: MessageSquare, label: 'SMS Logs', color: 'text-yellow-400' },
    { to: '/ai-assistant', icon: Bot, label: 'AI Assistant', color: 'text-violet-400' },
  ];

  const patientNav: NavItem[] = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', color: 'text-blue-400' },
    { to: '/my-medications', icon: Pill, label: 'My Medications', color: 'text-purple-400' },
    { to: '/adherence', icon: Activity, label: 'Adherence Log', color: 'text-emerald-400' },
    { to: '/ai-assistant', icon: Bot, label: 'AI Assistant', color: 'text-violet-400' },
  ];

  const navItems = isDoctor ? doctorNav : patientNav;

  const handleLogout = () => {
    logoutUser();
    navigate('/login');
  };

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed left-0 top-0 bottom-0 z-50 w-64 bg-white border-r border-gray-200 flex flex-col transition-transform duration-300 pt-16 ${isOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
        {/* User Info */}
        <div className="px-4 py-5 border-b border-gray-100 bg-gray-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
              {currentUser?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-gray-900 font-bold text-sm truncate">{currentUser?.name}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span className="text-emerald-600 font-medium text-xs capitalize">{currentUser?.role}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest px-3 mb-3">
            {isDoctor ? 'Doctor Portal' : 'Patient Portal'}
          </p>

          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${isActive
                  ? 'bg-blue-50 text-blue-700 border border-blue-100'
                  : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-blue-600' : item.color || 'text-gray-400'}`} />
                  <span className="flex-1">{item.label}</span>
                  {item.badge != null && item.badge > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-bold min-w-[18px] text-center">
                      {item.badge}
                    </span>
                  )}
                  {isActive && <ChevronRight className="w-3 h-3 text-blue-600" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Bottom */}
        <div className="px-3 py-4 border-t border-gray-200 bg-gray-50/50 space-y-1">
          <NavLink to="/settings" onClick={onClose}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-gray-500 hover:text-gray-900 hover:bg-gray-200/50 transition-all">
            <Settings className="w-4 h-4" />
            Settings
          </NavLink>
          <button onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-gray-500 hover:text-red-700 hover:bg-red-50 transition-all">
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>

        {/* Brand */}
        <div className="px-4 py-3 border-t border-gray-200 bg-gray-100/50">
          <div className="flex items-center gap-2 opacity-60">
            <Shield className="w-3 h-3 text-blue-600" />
            <span className="text-gray-500 text-[10px] font-bold">MedGuard AI v1.0</span>
          </div>
        </div>
      </aside>
    </>
  );
}