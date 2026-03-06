/**
 * Emergency Service
 * Handles API calls for notifying emergency contacts.
 */

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/**
 * Notify the emergency contact for a specific patient.
 * @param patientId The MongoDB ID of the patient
 * @returns Object containing success status and message
 */
export async function notifyEmergencyContact(patientId: string): Promise<{ success: boolean; message: string }> {
    try {
        const response = await fetch(`${API_BASE}/notify-emergency/${patientId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                // Authorization: `Bearer ${localStorage.getItem('token')}` // If auth is enabled
            },
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to notify emergency contact');
        }

        return {
            success: true,
            message: data.message || 'Notification Sent',
        };
    } catch (error: any) {
        console.error('Emergency Notification Error:', error);
        return {
            success: false,
            message: error.message || 'Failed to send notification',
        };
    }
}
