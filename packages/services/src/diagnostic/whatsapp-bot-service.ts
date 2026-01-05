import { getDiagnosticTenantContext } from '@healthai/database'
import { createWhatsAppProvider } from '@healthai/integrations'
import { LeadService } from './lead-service'

export class WhatsAppBotService {
    /**
     * Handle incoming WhatsApp message
     */
    static async handleIncomingMessage(tenantId: string, message: {
        from: string
        messageId: string
        type: string
        text?: string
        timestamp: string
    }) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        console.log(`[WhatsAppBot] Processing message from ${message.from}`)

        // Get or create conversation
        let conversation = await db.whatsAppConversation.findUnique({
            where: {
                tenantId_phoneNumber: {
                    tenantId,
                    phoneNumber: message.from
                }
            }
        })

        if (!conversation) {
            // Check if this is an existing patient
            const patient = await db.patient.findFirst({
                where: { tenantId, phone: message.from }
            })

            // Check if this is an existing lead
            const lead = await db.lead.findFirst({
                where: { tenantId, phone: message.from }
            })

            conversation = await db.whatsAppConversation.create({
                data: {
                    tenantId,
                    phoneNumber: message.from,
                    sessionId: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                    state: 'greeting',
                    context: {},
                    patientId: patient?.id,
                    leadId: lead?.id
                }
            })
        }

        // Save incoming message
        await db.whatsAppMessage.create({
            data: {
                conversationId: conversation.id,
                direction: 'inbound',
                messageType: message.type,
                content: message.text || '',
                waMessageId: message.messageId,
                timestamp: new Date(parseInt(message.timestamp) * 1000)
            }
        })

        // Detect intent from message
        const intent = await this.detectIntent(message.text || '', conversation.state)

        // Generate response based on intent and state
        const response = await this.generateResponse(tenantId, conversation, intent, message.text || '')

        // Send response
        await this.sendResponse(tenantId, message.from, response.message)

        // Save outgoing message
        await db.whatsAppMessage.create({
            data: {
                conversationId: conversation.id,
                direction: 'outbound',
                messageType: 'text',
                content: response.message,
                detectedIntent: intent.name,
                confidence: intent.confidence
            }
        })

        // Define context type explicitly or cast it
        const nextState = (conversation.context as any)?.nextState || 'START'
        const action = (conversation.context as any)?.action

        // Also check leadData if needed
        const leadData = (conversation.context as any)?.leadData

        // Update conversation state
        await db.whatsAppConversation.update({
            where: { id: conversation.id },
            data: {
                lastMessageAt: new Date(),
                state: response.nextState || conversation.state,
                context: response.context || conversation.context
            }
        })

        // Handle special actions (e.g., create lead)
        if (response.action === 'create_lead' && response.leadData) {
            await this.createLeadFromConversation(tenantId, conversation, response.leadData)
        }
    }

    /**
     * Detect intent from user message
     */
    private static async detectIntent(text: string, currentState: string) {
        const lowerText = text.toLowerCase()

        // Greeting detection
        if (lowerText.match(/\b(hi|hello|hey|namaste)\b/)) {
            return { name: 'greeting', confidence: 0.95, nextState: 'main_menu' }
        }

        // Appointment booking
        if (lowerText.match(/\b(book|appointment|schedule|test)\b/)) {
            return { name: 'book_appointment', confidence: 0.9, nextState: 'booking_test' }
        }

        // Result inquiry
        if (lowerText.match(/\b(result|report|download)\b/)) {
            return { name: 'check_results', confidence: 0.9, nextState: 'checking_results' }
        }

        // Location inquiry
        if (lowerText.match(/\b(location|address|where|direction)\b/)) {
            return { name: 'get_location', confidence: 0.9, nextState: 'main_menu' }
        }

        // Pricing inquiry
        if (lowerText.match(/\b(price|cost|charge|fee|rate)\b/)) {
            return { name: 'get_pricing', confidence: 0.85, nextState: 'pricing_inquiry' }
        }

        // Hours inquiry
        if (lowerText.match(/\b(time|hour|open|close|timing)\b/)) {
            return { name: 'get_hours', confidence: 0.85, nextState: 'main_menu' }
        }

        // Talk to human
        if (lowerText.match(/\b(talk|speak|human|agent|help)\b/)) {
            return { name: 'talk_to_human', confidence: 0.9, nextState: 'transfer_to_human' }
        }

        // Number selection (for menu options)
        if (lowerText.match(/^[1-5]$/)) {
            return { name: 'menu_selection', confidence: 1.0, data: parseInt(lowerText) }
        }

        // Default
        return { name: 'unknown', confidence: 0.5, nextState: currentState }
    }

    /**
     * Generate bot response based on intent and state
     */
    private static async generateResponse(
        tenantId: string,
        conversation: any,
        intent: any,
        userMessage: string
    ): Promise<{
        message: string
        nextState: string
        action?: string
        context?: any
        leadData?: any
    }> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Get tenant config for personalization
        const config = await db.tenantConfig.findUnique({
            where: { tenantId }
        })

        const clinicName = config?.tenantName || 'Our Diagnostic Center'

        switch (intent.name) {
            case 'greeting':
                return {
                    message: `Hello! 👋 Welcome to ${clinicName}!

How can I help you today?

1️⃣ Book a test
2️⃣ Check test results
3️⃣ Get location & timings
4️⃣ View pricing
5️⃣ Talk to our team

Reply with a number or describe what you need.`,
                    nextState: 'main_menu'
                }

            case 'book_appointment':
            case 'menu_selection':
                if (intent.data === 1 || intent.name === 'book_appointment') {
                    return {
                        message: `Great! I can help you book a test. 🔬

What type of test are you looking for?

1️⃣ Blood tests (CBC, Sugar, Thyroid, etc.)
2️⃣ Imaging (X-ray, Ultrasound, CT, MRI)
3️⃣ Health packages
4️⃣ Other tests

Reply with the number or test name.`,
                        nextState: 'booking_test_type'
                    }
                }
                break

            case 'check_results':
                return {
                    message: `To check your test results, please provide:

📱 Your registered mobile number
OR
🔢 Your booking ID (e.g., APT-12345)

I'll fetch your results for you.`,
                    nextState: 'checking_results_input'
                }

            case 'get_location':
                return {
                    message: `📍 **${clinicName}**

🏥 Address: [Your Address Here]
📞 Phone: [Your Phone]

🗺️ Google Maps: [Map Link]

⏰ **Timings:**
Mon-Sat: 8:00 AM - 8:00 PM
Sunday: 9:00 AM - 2:00 PM

How else can I help you?`,
                    nextState: 'main_menu'
                }

            case 'get_pricing':
                return {
                    message: `💰 **Popular Test Prices:**

🩸 Blood Tests:
• CBC - ₹300
• Blood Sugar - ₹150
• Thyroid Profile - ₹500

📸 Imaging:
• X-Ray - ₹400
• Ultrasound - ₹800
• CT Scan - ₹3,500

📦 Health Packages:
• Basic - ₹1,500
• Comprehensive - ₹3,500

For detailed pricing, reply with the test name or call us!

What would you like to do next?`,
                    nextState: 'main_menu'
                }

            case 'talk_to_human':
                // Create a lead for follow-up
                return {
                    message: `I'll connect you with our team! 👨‍⚕️

To help us serve you better, please share:
• Your name
• What you need help with

Our team will call you within 30 minutes.`,
                    nextState: 'collecting_lead_info',
                    action: 'prepare_lead'
                }

            default:
                return {
                    message: `I'm not sure I understood that. 🤔

Here's what I can help with:

1️⃣ Book a test
2️⃣ Check results
3️⃣ Location & timings
4️⃣ Pricing
5️⃣ Talk to our team

Reply with a number or describe what you need.`,
                    nextState: 'main_menu'
                }
        }

        return {
            message: 'How can I help you?',
            nextState: 'main_menu'
        }
    }

    /**
   * Send WhatsApp message
   */
    private static async sendResponse(tenantId: string, to: string, message: string) {
        try {
            // Get WhatsApp integration configuration from database
            const { IntegrationConfigurationService, createWhatsAppProvider } = await import('@healthai/services')

            const whatsappIntegration = await IntegrationConfigurationService.getIntegration(
                tenantId,
                'whatsapp'
            )

            if (!whatsappIntegration) {
                console.error('[WhatsAppBot] No WhatsApp integration configured for tenant:', tenantId)
                return
            }

            if (whatsappIntegration.status !== 'active') {
                console.error('[WhatsAppBot] WhatsApp integration is not active:', whatsappIntegration.status)
                return
            }

            // Create provider with encrypted configuration from database
            const provider = createWhatsAppProvider(whatsappIntegration.config as any)

            // Send message
            await provider.sendMessage(to, message)

            console.log(`[WhatsAppBot] Message sent to ${to}`)
        } catch (error) {
            console.error('[WhatsAppBot] Failed to send message:', error)
        }
    }

    /**
     * Create lead from conversation
     */
    private static async createLeadFromConversation(
        tenantId: string,
        conversation: any,
        leadData: any
    ) {
        try {
            await LeadService.createLead(tenantId, {
                firstName: leadData.firstName || 'Unknown',
                lastName: leadData.lastName || '',
                phone: conversation.phoneNumber,
                whatsappNumber: conversation.phoneNumber,
                source: 'whatsapp_bot',
                sourceDetails: {
                    conversationId: conversation.id,
                    sessionId: conversation.sessionId
                },
                whatsappConsent: true,

                notes: `Lead created from WhatsApp bot conversation`
            })

            console.log(`[WhatsAppBot] Created lead from conversation ${conversation.id}`)
        } catch (error) {
            console.error('[WhatsAppBot] Failed to create lead:', error)
        }
    }

    /**
     * Get conversation history
     */
    static async getConversationHistory(tenantId: string, phoneNumber: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const conversation = await db.whatsAppConversation.findUnique({
            where: {
                tenantId_phoneNumber: {
                    tenantId,
                    phoneNumber
                }
            },
            include: {
                messages: {
                    orderBy: { timestamp: 'desc' },
                    take: 50
                }
            }
        })

        return conversation
    }

    /**
     * Reset conversation state
     */
    static async resetConversation(tenantId: string, conversationId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.whatsAppConversation.update({
            where: { id: conversationId },
            data: {
                state: 'greeting',
                context: {},
                isActive: true
            }
        })
    }
}
