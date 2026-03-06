// ============================================
// MedGuard AI — AI Health Risk Analyzer Service
// Analyzes patient adherence + vitals to compute
// a tri-level risk score with recommendations.
// ============================================

import type { AIHealthRisk, AIRiskLevel, User } from '../types';
import type { Medication } from '../types';

// Parse systolic value from a string like "130/85 mmHg" → 130
function parseSystolic(bp?: string): number | null {
    if (!bp) return null;
    const match = bp.match(/(\d+)\s*\/\s*(\d+)/);
    return match ? parseInt(match[1], 10) : null;
}

// Parse blood sugar value from a string like "145 mg/dL" → 145
function parseSugar(sugar?: string): number | null {
    if (!sugar) return null;
    const match = sugar.match(/(\d+(\.\d+)?)/);
    return match ? parseFloat(match[1]) : null;
}

/**
 * Compute AI health risk for a patient.
 * Rule:
 *   Adherence > 75%  → Low  Risk
 *   Adherence 50–75% → Medium Risk
 *   Adherence < 50%  → High Risk
 *
 * Vitals (BP, sugar) can elevate the classification by one level.
 */
export function analyzePatientRisk(
    patient: User,
    medications: Medication[]
): AIHealthRisk {
    // ── Adherence ──────────────────────────────────────────────────────────────
    const allLogs = medications.flatMap((m) => m.adherenceLogs);
    const takenCount = allLogs.filter((l) => l.status === 'taken').length;
    const adherence = allLogs.length > 0 ? Math.round((takenCount / allLogs.length) * 100) : 100;

    // ── Missed streak ──────────────────────────────────────────────────────────
    const recentMissed = medications.flatMap((m) =>
        m.adherenceLogs.slice(-6).filter((l) => l.status === 'missed')
    ).length;

    // ── Vitals ─────────────────────────────────────────────────────────────────
    const systolic = parseSystolic(patient.bloodPressure);
    const sugar = parseSugar(patient.sugarLevel);

    const factors: string[] = [];
    let vitalRisk = 0; // 0 = ok, 1 = moderate concern, 2 = high concern

    if (systolic !== null) {
        if (systolic >= 140) {
            factors.push(`High blood pressure detected (${systolic} mmHg systolic)`);
            vitalRisk = Math.max(vitalRisk, 2);
        } else if (systolic >= 130) {
            factors.push(`Elevated blood pressure (${systolic} mmHg systolic)`);
            vitalRisk = Math.max(vitalRisk, 1);
        }
    }

    if (sugar !== null) {
        if (sugar >= 200) {
            factors.push(`Very high blood sugar (${sugar} mg/dL)`);
            vitalRisk = Math.max(vitalRisk, 2);
        } else if (sugar >= 126) {
            factors.push(`High blood sugar (${sugar} mg/dL)`);
            vitalRisk = Math.max(vitalRisk, 1);
        }
    }

    if (recentMissed >= 4) {
        factors.push(`${recentMissed} missed doses in the last 3 days`);
    }

    // ── Base level from adherence ──────────────────────────────────────────────
    let level: AIRiskLevel;
    if (adherence > 75) {
        level = 'low';
    } else if (adherence >= 50) {
        level = 'medium';
    } else {
        level = 'high';
    }

    // ── Elevate by vitals ──────────────────────────────────────────────────────
    if (vitalRisk >= 2 && level === 'low') level = 'medium';
    if (vitalRisk >= 2 && level === 'medium') level = 'high';
    if (vitalRisk >= 1 && level === 'low' && adherence < 80) level = 'medium';

    // ── Recommendation ─────────────────────────────────────────────────────────
    let recommendation: string;
    if (level === 'low') {
        recommendation =
            `Great job! Your adherence is ${adherence}%. Keep taking your medications on time to maintain your excellent health record.`;
    } else if (level === 'medium') {
        recommendation =
            `Your adherence is ${adherence}%. You have missed some doses recently. Please follow your prescription schedule carefully and consult your doctor if you are experiencing side effects.`;
    } else {
        recommendation =
            `⚠️ Critical: Your adherence is only ${adherence}%. Missing medications regularly puts your health at serious risk. Please take your medications immediately and contact your doctor or emergency contact.`;
    }

    if (factors.length === 0 && level === 'low') {
        factors.push(`Adherence ${adherence}% is above the safe threshold`);
    }

    return {
        level,
        adherence,
        recommendation,
        factors,
        alertTriggered: level === 'high',
    };
}

// ── Doctor-side summary (all patients) ────────────────────────────────────────

export interface AIOverviewStats {
    lowRisk: number;
    mediumRisk: number;
    highRisk: number;
    total: number;
    averageAdherence: number;
}

export interface PatientRiskSummary {
    patient: User;
    risk: AIHealthRisk;
    hasEmergencyContact: boolean;
    alertSent: boolean;
}

export function computeAIOverview(
    patients: User[],
    medications: Medication[],
    alertedPatientIds: Set<string>
): { stats: AIOverviewStats; patientRisks: PatientRiskSummary[] } {
    const patientRisks: PatientRiskSummary[] = patients.map((patient) => {
        const patMeds = medications.filter((m) => m.patientId === patient.id);
        const risk = analyzePatientRisk(patient, patMeds);
        return {
            patient,
            risk,
            hasEmergencyContact: !!(patient.emergencyContactName && patient.emergencyContactPhone),
            alertSent: alertedPatientIds.has(patient.id),
        };
    });

    const stats: AIOverviewStats = {
        lowRisk: patientRisks.filter((p) => p.risk.level === 'low').length,
        mediumRisk: patientRisks.filter((p) => p.risk.level === 'medium').length,
        highRisk: patientRisks.filter((p) => p.risk.level === 'high').length,
        total: patients.length,
        averageAdherence:
            patientRisks.length > 0
                ? Math.round(
                    patientRisks.reduce((s, p) => s + p.risk.adherence, 0) / patientRisks.length
                )
                : 0,
    };

    return { stats, patientRisks };
}
