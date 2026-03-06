const mongoose = require("mongoose");

// ── Feature 2: Emergency Contact Sub-Document ─────────────────────────────────
const emergencyContactSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },
    phone: { type: String, trim: true },
    relation: { type: String, trim: true }, // e.g. "Spouse", "Parent"
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String },
    password: { type: String, required: true },

    role: {
      type: String,
      enum: ["doctor", "patient"],
      required: true,
    },

    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    // Doctor assigned to this patient for secure chat (Feature 6)
    assignedDoctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },


    // Feature 2 – Emergency contact details
    emergencyContact: {
      type: emergencyContactSchema,
      default: {},
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
