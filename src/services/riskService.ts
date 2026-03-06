// ============================================
// MedGuard AI - Risk Prediction Engine
// riskScore = (0.5 × missedLast7Days%) +
//             (0.3 × overallAdherence%) +
//             (0.2 × missedStreakWeight)
// ============================================

import type { Medication, RiskCalculation, RiskLevel } from '../types';

const WEIGHTS = {
  MISSED_LAST_7: 0.5,
  OVERALL_ADHERENCE: 0.3,
  MISSED_STREAK: 0.2,
} as const;

const THRESHOLDS = {
  HIGH_RISK: 60,
  MEDIUM_RISK: 30,
  ESCALATION_ADHERENCE: 40,
  ESCALATION_CONSECUTIVE: 3,
} as const;

export function calculateRisk(medication: Medication): RiskCalculation {
  const logs = medication.adherenceLogs;
  const now = new Date();

  // ── Overall adherence ─────────────────────────────────────────────────────
  const totalDoses = logs.length;
  const takenDoses = logs.filter((l) => l.status === 'taken').length;
  const overallAdherence =
    totalDoses > 0 ? ((totalDoses - (totalDoses - takenDoses)) / totalDoses) * 100 : 100;
  // Adherence failure (inverse - higher missed = higher risk)
  const overallAdherenceRisk = 100 - overallAdherence;

  // ── Last 7 days ───────────────────────────────────────────────────────────
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const last7Logs = logs.filter((l) => new Date(l.date) >= sevenDaysAgo);
  const last7Missed = last7Logs.filter((l) => l.status === 'missed').length;
  const missedLast7DaysPercent =
    last7Logs.length > 0 ? (last7Missed / last7Logs.length) * 100 : 0;

  // ── Consecutive missed streak ─────────────────────────────────────────────
  let consecutiveMissed = 0;
  const sortedLogs = [...logs].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  for (const log of sortedLogs) {
    if (log.status === 'missed') {
      consecutiveMissed++;
    } else {
      break;
    }
  }

  // Streak weight: 0-100 scale (3+ consecutive = escalation zone)
  const missedStreakWeight = Math.min((consecutiveMissed / 7) * 100, 100);

  // ── Composite risk score ──────────────────────────────────────────────────
  const riskScore =
    WEIGHTS.MISSED_LAST_7 * missedLast7DaysPercent +
    WEIGHTS.OVERALL_ADHERENCE * overallAdherenceRisk +
    WEIGHTS.MISSED_STREAK * missedStreakWeight;

  const riskLevel = classifyRisk(riskScore);

  return {
    riskScore: Math.round(riskScore * 10) / 10,
    riskLevel,
    missedLast7Days: last7Missed,
    overallAdherence: Math.round(overallAdherence * 10) / 10,
    missedStreakWeight: Math.round(missedStreakWeight * 10) / 10,
    consecutiveMissed,
    totalDoses,
    takenDoses,
  };
}

export function classifyRisk(score: number): RiskLevel {
  if (score >= THRESHOLDS.HIGH_RISK) return 'high';
  if (score >= THRESHOLDS.MEDIUM_RISK) return 'medium';
  return 'low';
}

export function shouldEscalate(medication: Medication): {
  should: boolean;
  reason: string;
} {
  const { overallAdherence, consecutiveMissed } = calculateRisk(medication);

  if (overallAdherence < THRESHOLDS.ESCALATION_ADHERENCE) {
    return {
      should: true,
      reason: `Adherence dropped below ${THRESHOLDS.ESCALATION_ADHERENCE}% (current: ${overallAdherence.toFixed(1)}%)`,
    };
  }

  if (consecutiveMissed >= THRESHOLDS.ESCALATION_CONSECUTIVE) {
    return {
      should: true,
      reason: `${consecutiveMissed} consecutive missed doses detected`,
    };
  }

  return { should: false, reason: '' };
}

export function getRiskColor(level: RiskLevel): string {
  switch (level) {
    case 'high': return 'text-red-400 bg-red-500/10 border-red-500/30';
    case 'medium': return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30';
    case 'low': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
  }
}

export function getRiskBadgeClass(level: RiskLevel): string {
  switch (level) {
    case 'high': return 'bg-red-500/20 text-red-400 border border-red-500/40';
    case 'medium': return 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/40';
    case 'low': return 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40';
  }
}

export function getAdherenceColor(percent: number): string {
  if (percent >= 80) return '#10b981'; // emerald
  if (percent >= 60) return '#f59e0b'; // amber
  return '#ef4444'; // red
}

export { THRESHOLDS };