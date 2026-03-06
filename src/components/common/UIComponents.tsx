import React from 'react';
import type { RiskLevel } from '../../types';
import { getRiskBadgeClass } from '../../services/riskService';

interface RiskBadgeProps {
  level: RiskLevel;
  score?: number;
  size?: 'sm' | 'md' | 'lg';
}

const LABELS: Record<RiskLevel, string> = {
  low: '🟢 Low Risk',
  medium: '🟠 Medium Risk',
  high: '🔴 High Risk',
};

// Removed DOTS config since emojis are used

export default function RiskBadge({ level, score, size = 'md' }: RiskBadgeProps) {
  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
    lg: 'text-sm px-3 py-1.5',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-medium ${getRiskBadgeClass(level)} ${sizeClasses[size]}`}>
      {LABELS[level]}
      {score !== undefined && <span className="opacity-70 font-normal">({score.toFixed(0)})</span>}
    </span>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ElementType;
  color?: string;
  trend?: { value: number; label: string };
  badge?: React.ReactNode;
  onClick?: () => void;
}

export function StatCard({ title, value, subtitle, icon: Icon, color = 'blue', trend, badge, onClick }: StatCardProps) {
  const colorMap: Record<string, { gradient: string; icon: string; text: string; border: string }> = {
    blue: { gradient: 'from-blue-50 to-white', icon: 'text-blue-600 bg-blue-100', text: 'text-blue-600', border: 'border-blue-100' },
    cyan: { gradient: 'from-cyan-50 to-white', icon: 'text-cyan-600 bg-cyan-100', text: 'text-cyan-600', border: 'border-cyan-100' },
    purple: { gradient: 'from-purple-50 to-white', icon: 'text-purple-600 bg-purple-100', text: 'text-purple-600', border: 'border-purple-100' },
    emerald: { gradient: 'from-emerald-50 to-white', icon: 'text-emerald-600 bg-emerald-100', text: 'text-emerald-600', border: 'border-emerald-100' },
    red: { gradient: 'from-red-50 to-white', icon: 'text-red-600 bg-red-100', text: 'text-red-600', border: 'border-red-100' },
    yellow: { gradient: 'from-yellow-50 to-white', icon: 'text-yellow-600 bg-yellow-100', text: 'text-yellow-600', border: 'border-yellow-100' },
    rose: { gradient: 'from-rose-50 to-white', icon: 'text-rose-600 bg-rose-100', text: 'text-rose-600', border: 'border-rose-100' },
  };

  const c = colorMap[color] || colorMap.blue;

  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden rounded-2xl border ${c.border} bg-gradient-to-br ${c.gradient} bg-white shadow-sm p-5 ${onClick ? 'cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all' : ''}`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-xl ${c.icon} flex items-center justify-center`}>
          <Icon className="w-5 h-5" />
        </div>
        {badge && <div>{badge}</div>}
        {trend && (
          <div className={`flex items-center gap-1 text-xs font-medium ${trend.value >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
            <span>{trend.value >= 0 ? '↑' : '↓'}</span>
            <span>{Math.abs(trend.value)}%</span>
          </div>
        )}
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-800 mb-0.5">{value}</p>
        <p className="text-sm font-medium text-gray-500">{title}</p>
        {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
      </div>
      {/* Decorative glow */}
      <div className={`absolute -right-4 -bottom-4 w-24 h-24 rounded-full ${c.icon} opacity-10 blur-xl`} />
    </div>
  );
}

// ─── Progress Ring ────────────────────────────────────────────────────────────

interface ProgressRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  children?: React.ReactNode;
  animate?: boolean;
}

export function ProgressRing({ percent, size = 80, strokeWidth = 8, color, children, animate = true }: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(Math.max(percent, 0), 100) / 100) * circumference;

  const getColor = () => {
    if (color) return color;
    if (percent >= 80) return '#10b981';
    if (percent >= 60) return '#f59e0b';
    return '#ef4444';
  };

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#e2e8f0" strokeWidth={strokeWidth} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={getColor()}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: animate ? 'stroke-dashoffset 0.8s ease' : 'none' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {children || (
          <span className="text-sm font-bold text-gray-700">{Math.round(percent)}%</span>
        )}
      </div>
    </div>
  );
}

// ─── Alert Banner ─────────────────────────────────────────────────────────────

interface AlertBannerProps {
  type: 'critical' | 'warning' | 'info';
  title: string;
  message: string;
  onDismiss?: () => void;
}

const ALERT_STYLES = {
  critical: 'bg-red-50 border-red-200 text-red-700',
  warning: 'bg-yellow-50 border-yellow-200 text-yellow-700',
  info: 'bg-blue-50 border-blue-200 text-blue-700',
};

export function AlertBanner({ type, title, message, onDismiss }: AlertBannerProps) {
  return (
    <div className={`flex items-start gap-3 p-4 rounded-xl border ${ALERT_STYLES[type]}`}>
      <div className="w-2 h-2 rounded-full bg-current mt-1.5 flex-shrink-0 animate-pulse" />
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm">{title}</p>
        <p className="text-xs opacity-80 mt-0.5">{message}</p>
      </div>
      {onDismiss && (
        <button onClick={onDismiss} className="text-current opacity-60 hover:opacity-100 transition-opacity ml-2">
          ×
        </button>
      )}
    </div>
  );
}

// ─── Section Header ───────────────────────────────────────────────────────────

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export function SectionHeader({ title, subtitle, action }: SectionHeaderProps) {
  return (
    <div className="flex items-start justify-between mb-6 border-b border-gray-100 pb-4">
      <div>
        <h2 className="text-lg font-bold text-gray-800">{title}</h2>
        {subtitle && <p className="text-gray-500 text-sm mt-0.5">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}