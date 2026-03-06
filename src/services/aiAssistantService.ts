/**
 * MedGuard AI – AI Assistant Service
 *
 * Simulated AI assistant with role-aware responses.
 * Patients get guidance on app usage and medication info.
 * Doctors get medication suggestions and clinical insights.
 *
 * Ready for future integration with real AI APIs (Gemini, OpenAI, etc).
 */

export interface AIMessage {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
}

// ── Simulated Response Database ──────────────────────────────────────────────

const PATIENT_RESPONSES: Record<string, string> = {
    // Navigation help
    'medication': '💊 **Viewing Your Medications**\n\nTo see your medication schedule:\n1. Go to **My Medications** from the sidebar\n2. You\'ll see all prescribed medicines with dosages and schedules\n3. Click any medication card for detailed instructions\n\n⏰ Reminders are shown on your dashboard!',

    'schedule': '📅 **Your Medication Schedule**\n\nYour schedule is visible on the Dashboard under "Today\'s Schedule". Each medication shows:\n- **Time**: When to take it (Morning/Evening/Night)\n- **Dosage**: Exact amount prescribed\n- **Status**: Whether you\'ve marked it as taken\n\nTip: Tap the ✅ button to mark a dose as taken!',

    'side effect': '⚠️ **Experiencing Side Effects?**\n\nPlease note: I cannot provide medical advice on managing side effects.\n\n**What you should do:**\n1. Note down the symptoms and when they started\n2. Contact your doctor through the **Chat with Doctor** feature\n3. If it\'s severe or an emergency, call your emergency contact or visit the ER\n\nYour doctor can adjust your medication if needed.',

    'adherence': '📊 **Your Adherence Tracking**\n\nTo view your medication adherence:\n1. Go to **Adherence Log** in the sidebar\n2. You\'ll see a calendar view of taken/missed doses\n3. Your adherence percentage is shown at the top\n\n🎯 Goal: Keep adherence above 80% for best results!',

    'refill': '💊 **Medication Refills**\n\nTo check your medication supply:\n1. Go to **My Medications**\n2. Each medicine shows "Tablets Remaining"\n3. When supply runs low, a ⚠️ warning appears\n\n**Need a refill?** Use the **Purchase** button on the medication card, or message your doctor via Chat.',

    'emergency': '🚨 **Emergency Contacts**\n\nYour emergency contact info is saved in your profile.\n\n**If you\'re having a medical emergency:**\n1. Call emergency services (911) immediately\n2. Your emergency contact will be notified via SMS\n3. Your doctor will receive an alert\n\nFor non-urgent concerns, use the **Chat with Doctor** feature.',

    'report': '📋 **Your Medical Records**\n\nTo view your medical records:\n1. Go to your **Dashboard**\n2. Scroll down to the "Medical Records" section\n3. You\'ll see your conditions, allergies, and medical history\n\nYour doctor updates these records during your appointments.',

    'hello': '👋 **Hello! I\'m your MedGuard AI Assistant.**\n\nI can help you with:\n- 💊 Medication schedules & reminders\n- 📊 Understanding your adherence data\n- 🏥 Navigating the app features\n- 📋 Viewing your medical records\n- 💬 Connecting with your doctor\n\nWhat would you like help with?',

    'help': '🤖 **How Can I Help?**\n\nHere are some things you can ask me:\n\n- "How do I view my medications?"\n- "What\'s my adherence score?"\n- "How do I contact my doctor?"\n- "Where can I see my schedule?"\n- "How do I refill my medicine?"\n- "Where are my medical records?"\n\nJust type your question and I\'ll guide you! 😊',

    'doctor': '💬 **Contacting Your Doctor**\n\nTo chat with your doctor:\n1. Go to **Chat with Doctor** from your dashboard\n2. Type your message and press Enter\n3. Your doctor will see it in their portal\n\n📌 For urgent medical issues, please call your doctor directly or visit the emergency room.',

    'thank': '😊 You\'re welcome! I\'m here anytime you need help navigating MedGuard or understanding your medications. Stay healthy! 💪',
};

const DOCTOR_RESPONSES: Record<string, string> = {
    // Medication suggestions
    'hypertension': '💊 **Hypertension Management Suggestions**\n\n**First-line options:**\n- **Amlodipine** 5–10mg once daily (CCB)\n- **Lisinopril** 10–40mg once daily (ACE inhibitor)\n- **Losartan** 50–100mg once daily (ARB)\n\n**Common side effects:**\n- Amlodipine: ankle swelling, dizziness\n- Lisinopril: dry cough, hyperkalemia\n- Losartan: dizziness, hyperkalemia\n\n⚠️ *Advisory only. Please verify with patient history and contraindications.*',

    'diabetes': '💊 **Type 2 Diabetes Management**\n\n**First-line:**\n- **Metformin** 500mg BID, titrate to 1000mg BID\n\n**Add-on options:**\n- **Glimepiride** 1–4mg once daily (SU)\n- **Sitagliptin** 100mg once daily (DPP-4i)\n- **Empagliflozin** 10–25mg once daily (SGLT2i)\n\n**Monitoring:** HbA1c every 3 months, renal function\n\n⚠️ *Check renal function before starting Metformin. Advisory only.*',

    'cholesterol': '💊 **Hyperlipidemia Treatment Options**\n\n**Statins (first-line):**\n- **Atorvastatin** 10–80mg once daily\n- **Rosuvastatin** 5–40mg once daily\n\n**Adjuncts:**\n- **Ezetimibe** 10mg once daily\n- **Fenofibrate** 145mg once daily (for triglycerides)\n\n**Side effects:** Myalgia, elevated liver enzymes\n**Monitoring:** Lipid panel in 4–6 weeks, LFTs\n\n⚠️ *Advisory only. Adjust per patient risk profile.*',

    'infection': '💊 **Common Infection Treatment**\n\n**Respiratory (empiric):**\n- **Amoxicillin** 500mg TID × 7 days\n- **Azithromycin** 500mg day 1, then 250mg × 4 days\n\n**UTI (uncomplicated):**\n- **Nitrofurantoin** 100mg BID × 5 days\n- **TMP-SMX** DS BID × 3 days\n\n**Skin/soft tissue:**\n- **Cephalexin** 500mg QID × 7 days\n\n⚠️ *Check allergies and culture results when available. Advisory only.*',

    'pain': '💊 **Pain Management Options**\n\n**Mild-moderate:**\n- **Acetaminophen** 500–1000mg Q6H (max 3g/day)\n- **Ibuprofen** 400–600mg Q6-8H with food\n\n**Moderate-severe:**\n- **Naproxen** 250–500mg BID\n- **Diclofenac** 50mg BID-TID\n\n**Neuropathic:**\n- **Gabapentin** 300mg TID (titrate up)\n- **Pregabalin** 75mg BID\n\n⚠️ *Avoid NSAIDs in renal impairment, GI bleeding risk. Advisory only.*',

    'anxiety': '💊 **Anxiety/Depression Management**\n\n**First-line (SSRI):**\n- **Sertraline** 50mg once daily (titrate to 200mg)\n- **Escitalopram** 10mg once daily (max 20mg)\n\n**Anxiolytics (short-term):**\n- **Buspirone** 5mg TID (non-addictive)\n\n**Important:** Onset 2–4 weeks for SSRIs.\n**Monitoring:** Mood assessment, suicidal ideation screening\n\n⚠️ *Advisory only. Psychiatric referral recommended for complex cases.*',

    'hello': '👋 **Hello, Doctor! I\'m MedGuard AI Assistant.**\n\nI can help you with:\n- 💊 Medication suggestions by symptom/condition\n- 📊 Dosage recommendations and side effects\n- ⚠️ Drug interaction warnings\n- 📋 Treatment guidelines reference\n\nTry asking about: hypertension, diabetes, cholesterol, infections, pain management, or anxiety.',

    'help': '🤖 **Doctor\'s AI Assistant – Quick Guide**\n\nAsk me about conditions to get medication suggestions:\n\n- "Suggest medications for hypertension"\n- "What are options for type 2 diabetes?"\n- "Cholesterol treatment recommendations"\n- "Empiric antibiotics for infection"\n- "Pain management options"\n- "Anxiety/depression first-line therapy"\n\nAll suggestions include dosing, side effects, and safety warnings.',

    'patient': '👥 **Patient Management Tips**\n\nFrom your dashboard you can:\n1. **View high-risk patients** – flagged by adherence score\n2. **Chat with patients** – real-time messaging\n3. **Add new patients** – with full medical details\n4. **Review adherence** – medication tracking analytics\n5. **Set alerts** – SMS escalation for missed doses\n\nUse the sidebar to navigate to Patients, Analytics, or Alerts.',

    'thank': '👍 Happy to help, Doctor! Remember — all suggestions are advisory only. Your clinical judgment takes priority. Let me know if you need anything else!',
};

// ── Response Matching Engine ─────────────────────────────────────────────────

function findBestResponse(input: string, role: 'doctor' | 'patient'): string {
    const normalized = input.toLowerCase().trim();
    const responses = role === 'doctor' ? DOCTOR_RESPONSES : PATIENT_RESPONSES;

    // Direct keyword match
    for (const [keyword, response] of Object.entries(responses)) {
        if (normalized.includes(keyword)) {
            return response;
        }
    }

    // Fallback responses
    if (role === 'patient') {
        return `🤔 I'm not sure I understand that. Here are some things I can help with:\n\n` +
            `- 💊 "How do I view my medications?"\n` +
            `- 📊 "What's my adherence score?"\n` +
            `- 💬 "How do I contact my doctor?"\n` +
            `- 📅 "What's my medication schedule?"\n` +
            `- 🏥 "Where are my medical records?"\n\n` +
            `For medical advice, please contact your doctor through the Chat feature.`;
    }

    return `🤔 I don't have specific guidance for that query. Try asking about:\n\n` +
        `- **Conditions**: hypertension, diabetes, cholesterol, infections\n` +
        `- **Symptoms**: pain, anxiety, depression\n` +
        `- **App guidance**: patient management, alerts, analytics\n\n` +
        `All medication suggestions are advisory only and should be verified with clinical guidelines.`;
}

// ── Simulated Typing Delay ───────────────────────────────────────────────────

function simulateDelay(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 600 + Math.random() * 800));
}

// ── Public API ───────────────────────────────────────────────────────────────

/**
 * Get an AI response based on user input and role.
 * Simulates a brief typing delay for realism.
 */
export async function getAIResponse(
    userMessage: string,
    role: 'doctor' | 'patient'
): Promise<string> {
    await simulateDelay();
    return findBestResponse(userMessage, role);
}

/**
 * Create a new AI message object.
 */
export function createMessage(role: 'user' | 'assistant', content: string): AIMessage {
    return {
        id: `ai_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        role,
        content,
        timestamp: new Date().toISOString(),
    };
}
