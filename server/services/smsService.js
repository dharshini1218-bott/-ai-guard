/**
 * MedGuard AI – Simulated SMS Service
 *
 * Abstracts SMS delivery. In production, replace with Twilio, AWS SNS, etc.
 * All sent messages are stored in the in-memory log array for demo purposes.
 */

// In-memory SMS log (replace with DB persistence in production)
const smsLog = [];

/**
 * Send a simulated SMS notification.
 *
 * @param {object} options
 * @param {string} options.to - Phone number
 * @param {string} options.recipientName - Name of recipient
 * @param {string} options.message - Message body
 * @param {string} options.type - 'escalation' | 'refill' | 'reminder' | 'test'
 * @returns {Promise<object>} SMS delivery result
 */
const sendSMS = async ({ to, recipientName, message, type = 'notification' }) => {
  // Simulate network delay
  await new Promise((resolve) => setTimeout(resolve, 50 + Math.random() * 100));

  // Simulate 100% success rate
  const success = true;

  const entry = {
    id: `sms_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    to,
    recipientName: recipientName || 'Unknown',
    message,
    type,
    status: success ? 'delivered' : 'failed',
    sentAt: new Date().toISOString(),
    provider: 'MedGuard-SMS-Simulator',
    simulatedDelivery: true,
    ...(success ? {} : { errorCode: 'SIMULATED_FAILURE' }),
  };

  smsLog.push(entry);

  if (success) {
    console.log(`📱 [SMS] DELIVERED → ${to} (${type}): "${message.substring(0, 60)}..."`);
  } else {
    console.warn(`📱 [SMS] FAILED → ${to} (${type}): Simulated delivery failure`);
  }

  return entry;
};

/**
 * Send escalation alert to doctor and emergency contact.
 */
const sendEscalationAlert = async ({ patientName, patientPhone, doctorName, emergencyContactPhone, emergencyContactName, medicationName, reason }) => {
  const results = [];

  // SMS to emergency contact
  if (emergencyContactPhone) {
    const ecSMS = await sendSMS({
      to: emergencyContactPhone,
      recipientName: emergencyContactName || 'Emergency Contact',
      message: `🚨 MEDGUARD ALERT: ${patientName} has missed multiple doses of ${medicationName}. Reason: ${reason}. Please check on them immediately. — MedGuard AI`,
      type: 'escalation',
    });
    results.push(ecSMS);
  }

  // SMS to patient (if phone available)
  if (patientPhone) {
    const patientSMS = await sendSMS({
      to: patientPhone,
      recipientName: patientName,
      message: `⚠️ MedGuard Reminder: Your medication adherence for ${medicationName} needs attention. Please contact your doctor ${doctorName}. Missing doses is dangerous — take action now.`,
      type: 'escalation',
    });
    results.push(patientSMS);
  }

  return results;
};

/**
 * Send refill alert to patient.
 */
const sendRefillAlert = async ({ patientName, patientPhone, medicationName, daysLeft }) => {
  if (!patientPhone) return null;

  return sendSMS({
    to: patientPhone,
    recipientName: patientName,
    message: `💊 MedGuard Refill Alert: Your ${medicationName} supply is running low — only ${daysLeft} days remaining. Please contact your pharmacy or doctor to refill. — MedGuard AI`,
    type: 'refill',
  });
};

/**
 * Get all SMS logs (for doctor dashboard).
 */
const getSMSLogs = () => [...smsLog].reverse(); // Most recent first

/**
 * Clear SMS logs (for testing).
 */
const clearSMSLogs = () => {
  smsLog.length = 0;
};

module.exports = { sendSMS, sendEscalationAlert, sendRefillAlert, getSMSLogs, clearSMSLogs };