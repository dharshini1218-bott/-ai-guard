/**
 * MedGuard AI – Risk Prediction Engine
 *
 * Risk Score Formula:
 *   riskScore = (0.5 × missedLast7Days%) + (0.3 × overallMissed%) + (0.2 × streakWeight)
 *
 * Classifications:
 *   Low:    0–39
 *   Medium: 40–69
 *   High:   70–100
 */

/**
 * Calculate the consecutive missed streak weight (0–100).
 * Max weight reached at 7+ consecutive misses.
 */
const calculateStreakWeight = (logs) => {
  if (!logs || logs.length === 0) return 0;

  const sorted = [...logs].sort((a, b) => new Date(b.date) - new Date(a.date));
  let streak = 0;

  for (const log of sorted) {
    if (log.status === 'missed') {
      streak++;
    } else {
      break;
    }
  }

  // Normalize: 7 consecutive misses = max weight of 100
  return Math.min((streak / 7) * 100, 100);
};

/**
 * Calculate risk metrics from adherence logs.
 */
const calculateRiskMetrics = (logs) => {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const last7Logs = logs.filter((l) => new Date(l.date) >= sevenDaysAgo);
  const allLogs = logs;

  // Last 7 days missed percentage
  const missedLast7 =
    last7Logs.length > 0
      ? (last7Logs.filter((l) => l.status === 'missed').length / last7Logs.length) * 100
      : 0;

  // Overall missed percentage
  const overallMissed =
    allLogs.length > 0
      ? (allLogs.filter((l) => l.status === 'missed').length / allLogs.length) * 100
      : 0;

  // Consecutive missed streak weight
  const streakWeight = calculateStreakWeight(logs);

  // Overall adherence percentage (for display)
  const adherencePercent =
    allLogs.length > 0
      ? Math.round((allLogs.filter((l) => l.status === 'taken').length / allLogs.length) * 100)
      : 100;

  return { missedLast7, overallMissed, streakWeight, adherencePercent };
};

/**
 * Compute the final risk score and level for a medication.
 *
 * @param {Array} adherenceLogs - Array of AdherenceLog objects
 * @returns {{ riskScore: number, riskLevel: string, metrics: object }}
 */
const computeRisk = (adherenceLogs) => {
  if (!adherenceLogs || adherenceLogs.length === 0) {
    return { riskScore: 0, riskLevel: 'low', metrics: { adherencePercent: 100 } };
  }

  const { missedLast7, overallMissed, streakWeight, adherencePercent } =
    calculateRiskMetrics(adherenceLogs);

  // Weighted formula
  const riskScore = Math.round(
    0.5 * missedLast7 + 0.3 * overallMissed + 0.2 * streakWeight
  );

  const clampedScore = Math.min(Math.max(riskScore, 0), 100);

  let riskLevel;
  if (clampedScore >= 70) {
    riskLevel = 'high';
  } else if (clampedScore >= 40) {
    riskLevel = 'medium';
  } else {
    riskLevel = 'low';
  }

  return {
    riskScore: clampedScore,
    riskLevel,
    metrics: { missedLast7, overallMissed, streakWeight, adherencePercent },
  };
};

/**
 * Check if escalation should be triggered.
 * Conditions:
 *   - Adherence < 40% overall
 *   - OR 3 consecutive missed doses
 */
const shouldEscalate = (adherenceLogs) => {
  if (!adherenceLogs || adherenceLogs.length === 0) return { escalate: false };

  const allLogs = adherenceLogs;
  const taken = allLogs.filter((l) => l.status === 'taken').length;
  const adherencePct = allLogs.length > 0 ? (taken / allLogs.length) * 100 : 100;

  // Check consecutive misses
  const sorted = [...adherenceLogs].sort((a, b) => new Date(b.date) - new Date(a.date));
  let consecutive = 0;
  for (const log of sorted) {
    if (log.status === 'missed') consecutive++;
    else break;
  }

  if (adherencePct < 40) {
    return { escalate: true, reason: 'low_adherence', details: `Adherence dropped to ${Math.round(adherencePct)}%` };
  }

  if (consecutive >= 3) {
    return { escalate: true, reason: 'consecutive_missed', details: `${consecutive} consecutive missed doses` };
  }

  return { escalate: false };
};

/**
 * Feature 1 – Adherence Risk Detection
 *
 * Classifies adherence rate into a simple risk level string.
 *   rate >= 80 → "LOW"
 *   rate >= 50 → "MEDIUM"
 *   rate <  50 → "HIGH"
 *
 * @param {number} rate - Adherence percentage (0–100)
 * @returns {"LOW"|"MEDIUM"|"HIGH"}
 */
const calculateAdherenceRisk = (rate) => {
  if (rate >= 80) return 'LOW';
  if (rate >= 50) return 'MEDIUM';
  return 'HIGH';
};

module.exports = { computeRisk, shouldEscalate, calculateStreakWeight, calculateAdherenceRisk };