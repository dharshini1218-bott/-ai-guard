const mongoose = require('mongoose');

// ── AdherenceLog sub-document ──────────────────────────────────────────────────
const AdherenceLogSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['taken', 'missed', 'pending'],
      required: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    scheduledTime: {
      type: String, // e.g. "morning", "evening"
    },
    syncedAt: {
      type: Date,
    },
  },
  { _id: true }
);

// ── EscalationHistory sub-document ────────────────────────────────────────────
const EscalationHistorySchema = new mongoose.Schema(
  {
    triggeredAt: {
      type: Date,
      default: Date.now,
    },
    reason: {
      type: String,
      enum: ['low_adherence', 'consecutive_missed', 'manual'],
      required: true,
    },
    details: {
      type: String,
    },
    smsSent: {
      type: Boolean,
      default: false,
    },
    resolvedAt: {
      type: Date,
    },
  },
  { _id: true }
);

// ── ScheduleItem sub-document ──────────────────────────────────────────────────
const ScheduleItemSchema = new mongoose.Schema(
  {
    time: {
      type: String,
      enum: ['morning', 'afternoon', 'evening', 'night', 'custom'],
      required: true,
    },
    label: {
      type: String,
      trim: true,
    },
    customTime: {
      type: String, // HH:MM format for custom schedules
    },
  },
  { _id: false }
);

// ── Main Medication Schema ─────────────────────────────────────────────────────
const MedicationSchema = new mongoose.Schema(
  {
    medicineName: {
      type: String,
      required: [true, 'Medicine name is required'],
      trim: true,
      maxlength: [100, 'Medicine name cannot exceed 100 characters'],
    },
    dosage: {
      type: String,
      required: [true, 'Dosage is required'],
      trim: true,
    },
    schedule: {
      type: [ScheduleItemSchema],
      default: [],
      validate: {
        validator: (v) => v.length > 0,
        message: 'At least one schedule item is required',
      },
    },
    totalTablets: {
      type: Number,
      required: true,
      min: [1, 'Total tablets must be at least 1'],
    },
    tabletsPerDay: {
      type: Number,
      required: true,
      min: [1, 'Tablets per day must be at least 1'],
    },
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Patient reference is required'],
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Doctor reference is required'],
    },
    adherenceLogs: {
      type: [AdherenceLogSchema],
      default: [],
    },

    // ── Risk Engine Fields ────────────────────────────────────────────
    riskScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    riskLevel: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'low',
    },
    lastRiskCalculatedAt: {
      type: Date,
    },

    // ── Escalation Fields ─────────────────────────────────────────────
    isCritical: {
      type: Boolean,
      default: false,
    },
    escalationHistory: {
      type: [EscalationHistorySchema],
      default: [],
    },

    // ── Refill Fields ─────────────────────────────────────────────────
    tabletsRemaining: {
      type: Number,
      default: function () {
        return this.totalTablets;
      },
    },
    refillAlertSent: {
      type: Boolean,
      default: false,
    },

    notes: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    endDate: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// ── Virtual: daysLeft ──────────────────────────────────────────────────────────
MedicationSchema.virtual('daysLeft').get(function () {
  if (!this.tabletsPerDay || this.tabletsPerDay === 0) return Infinity;
  return Math.floor(this.tabletsRemaining / this.tabletsPerDay);
});

// ── Virtual: adherencePercentage ───────────────────────────────────────────────
MedicationSchema.virtual('adherencePercentage').get(function () {
  const logs = this.adherenceLogs || [];
  if (logs.length === 0) return 100;
  const taken = logs.filter((l) => l.status === 'taken').length;
  return Math.round((taken / logs.length) * 100);
});

MedicationSchema.set('toJSON', { virtuals: true });
MedicationSchema.set('toObject', { virtuals: true });

// ── Text index for search ──────────────────────────────────────────────────────
MedicationSchema.index({ medicineName: 'text', dosage: 'text' });
MedicationSchema.index({ patient: 1, isCritical: 1 });
MedicationSchema.index({ doctor: 1, riskLevel: 1 });

module.exports = mongoose.model('Medication', MedicationSchema);