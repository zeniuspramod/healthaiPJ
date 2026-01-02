/**
 * Seed data for Global WhatsApp Templates (Phase 1 Enhanced)
 */

module.exports = [
    {
        name: "Appointment Reminder",
        category: "appointment_reminder",
        language: "en",
        defaultHeader: "Appointment Reminder",
        defaultBody: "*Hello {{patient_name}}*,\n\nThis is a reminder for your appointment on *{{appointment_date}}* at *{{appointment_time}}* with Dr. {{doctor_name}}.\n\nPlease arrive 15 minutes early.",
        defaultFooter: "HealthAI Diagnostic Center",
        buttonType: "quick_reply",
        buttons: [
            { id: "1", type: "quick_reply", text: "✅ Confirm" },
            { id: "2", type: "quick_reply", text: "📅 Reschedule" },
            { id: "3", type: "quick_reply", text: "❌ Cancel" }
        ],
        useRichFormatting: true,
        variables: ["patient_name", "appointment_date", "appointment_time", "doctor_name"],
        description: "Send appointment reminders with quick reply buttons",
        isRecommended: true
    },
    {
        name: "Lab Results Ready",
        category: "result_ready",
        language: "en",
        defaultHeader: "test Results Ready",
        defaultBody: "*Hello {{patient_name}}*,\n\nYour *{{test_name}}* results are now available.\n\nPlease visit our portal to view your report.",
        defaultFooter: "HealthAI Diagnostic Center",
        buttonType: "call_to_action",
        buttons: [
            { id: "1", type: "url", text: "🌐 View Report", url: "{{portal_url}}" },
            { id: "2", type: "phone_number", text: "📞 Call Us", phone_number: "{{clinic_phone}}" }
        ],
        useRichFormatting: true,
        variables: ["patient_name", "test_name", "portal_url", "clinic_phone"],
        description: "Notify patients when lab results are ready with direct link",
        isRecommended: true
    },
    {
        name: "Welcome Message",
        category: "welcome",
        language: "en",
        defaultHeader: "Welcome to {{clinic_name}}",
        defaultBody: "Hello {{patient_name}},\n\nWelcome to *{{clinic_name}}*! We are committed to providing you with the best healthcare services.\n\nYour patient ID is `{{patient_id}}`.",
        defaultFooter: "Save this number",
        buttonType: "none",
        buttons: [],
        useRichFormatting: true,
        variables: ["clinic_name", "patient_name", "patient_id"],
        description: "Welcome new patients",
        isRecommended: true
    },
    {
        name: "Payment Reminder",
        category: "payment_reminder",
        language: "en",
        defaultHeader: "Payment Due",
        defaultBody: "Hello {{patient_name}},\n\nYou have a pending payment of *{{amount}}* for {{service_name}}.\n\nPlease pay by the due date to avoid late fees.",
        defaultFooter: "Secure Payment",
        buttonType: "call_to_action",
        buttons: [
            { id: "1", type: "url", text: "💳 Pay Now", url: "{{payment_link}}" }
        ],
        useRichFormatting: true,
        variables: ["patient_name", "amount", "service_name", "payment_link"],
        description: "Send payment reminders with payment link",
        isRecommended: false
    }
]
