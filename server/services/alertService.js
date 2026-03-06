/**
 * Emergency Alert Service
 * Handles sending notifications to emergency contacts.
 * Modular and ready for integration with external services like Twilio, WhatsApp, or Email.
 */

const sendEmergencyAlert = async (patient) => {
    try {
        if (!patient.emergencyContact || !patient.emergencyContact.phone) {
            console.warn(`Attempted to send emergency alert, but no contact details for patient: ${patient.name}`);
            return { success: false, message: "No emergency contact found for this patient." };
        }

        // CURRENT IMPLEMENTATION: Simulation (Printing to console)
        // FUTURE UPGRADE: Twilio integration goes here
        console.log("-----------------------------------------");
        console.log(`EMERGENCY ALERT SENT!`);
        console.log(`Target: ${patient.emergencyContact.name} (${patient.emergencyContact.phone})`);
        console.log(`Context: Patient ${patient.name} requires immediate medical attention.`);
        console.log("-----------------------------------------");

        return {
            success: true,
            message: `Emergency alert successfully sent to ${patient.emergencyContact.name}`
        };
    } catch (error) {
        console.error("Critical error in alert service:", error);
        return { success: false, message: "Failed to process emergency alert." };
    }
};

module.exports = {
    sendEmergencyAlert,
};
