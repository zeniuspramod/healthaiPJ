import type { Agent, AgentHandoff } from '@healthai/database/src/generated/diagnostic-client'

type Message = {
    role: 'user' | 'agent' | 'system'
    content: string
    timestamp?: Date
}

type ToolCall = {
    name: string
    args: Record<string, any>
    result?: any
}

type HandoffDecision = {
    shouldHandoff: boolean
    targetAgent?: string
    targetAgentId?: string
    reason?: string
}

export type TestResponse = {
    response: string
    debug: {
        intent: string
        confidence: number
        toolCalls: ToolCall[]
        handoffDecision: HandoffDecision | null
        processingTime: number
    }
}

/**
 * MockOrchestrator - Test agent behavior without real LLM calls
 * 
 * Simulates agent responses for testing purposes:
 * - Intent classification
 * - Tool selection
 * - Handoff decisions
 * - Response generation
 */
export class MockOrchestrator {
    private agent: Agent & { handoffs?: (AgentHandoff & { toAgent: Agent })[] }
    private conversationHistory: Message[] = []

    constructor(agent: Agent & { handoffs?: (AgentHandoff & { toAgent: Agent })[] }) {
        this.agent = agent
    }

    /**
     * Process a test message and return mock response with debug info
     */
    async handleTestMessage(message: string): Promise<TestResponse> {
        const startTime = Date.now()

        // Add user message to history
        this.conversationHistory.push({
            role: 'user',
            content: message,
            timestamp: new Date()
        })

        // Classify intent
        const intent = this.classifyIntent(message)

        // Check for handoff
        const handoffDecision = this.checkHandoff(intent, message)

        // Simulate tool calls
        const toolCalls = this.simulateToolCalls(intent)

        // Generate mock response
        const response = this.generateMockResponse(intent, toolCalls, handoffDecision)

        // Add agent response to history
        this.conversationHistory.push({
            role: 'agent',
            content: response,
            timestamp: new Date()
        })

        const processingTime = Date.now() - startTime

        return {
            response,
            debug: {
                intent,
                confidence: this.calculateConfidence(intent, message),
                toolCalls,
                handoffDecision,
                processingTime
            }
        }
    }

    /**
     * Classify user intent based on keywords
     */
    private classifyIntent(message: string): string {
        const lowerMessage = message.toLowerCase()

        // Define intent patterns
        const intentPatterns = {
            greeting: ['hello', 'hi', 'hey', 'good morning', 'good afternoon'],
            appointment: ['appointment', 'book', 'schedule', 'reschedule', 'cancel appointment'],
            billing: ['bill', 'payment', 'invoice', 'pay', 'cost', 'price', 'charge'],
            results: ['results', 'test results', 'report', 'lab report', 'ready'],
            status: ['status', 'where is', 'when will', 'how long'],
            help: ['help', 'assist', 'support', 'question']
        }

        // Check each pattern
        for (const [intent, keywords] of Object.entries(intentPatterns)) {
            if (keywords.some(keyword => lowerMessage.includes(keyword))) {
                return intent
            }
        }

        return 'general'
    }

    /**
     * Calculate confidence score based on keyword matching
     */
    private calculateConfidence(intent: string, message: string): number {
        if (intent === 'general') return 0.5

        const lowerMessage = message.toLowerCase()
        const intentKeywords = {
            greeting: ['hello', 'hi', 'hey'],
            appointment: ['appointment', 'book', 'schedule'],
            billing: ['bill', 'payment', 'invoice'],
            results: ['results', 'test', 'report']
        }

        const keywords = intentKeywords[intent] || []
        const matchCount = keywords.filter(kw => lowerMessage.includes(kw)).length

        // Higher match count = higher confidence
        return Math.min(0.6 + (matchCount * 0.15), 0.95)
    }

    /**
     * Check if message should trigger handoff to another agent
     */
    private checkHandoff(intent: string, message: string): HandoffDecision | null {
        if (!this.agent.handoffs || this.agent.handoffs.length === 0) {
            return null
        }

        const lowerMessage = message.toLowerCase()

        // Check each handoff rule
        for (const handoff of this.agent.handoffs) {
            // Check intent match
            if (handoff.intent && handoff.intent === intent) {
                return {
                    shouldHandoff: true,
                    targetAgent: handoff.toAgent.name,
                    targetAgentId: handoff.toAgentId,
                    reason: `Intent matched: ${intent}`
                }
            }

            // Check keyword match
            if (handoff.keywords && handoff.keywords.length > 0) {
                const keywordMatch = handoff.keywords.some(keyword =>
                    lowerMessage.includes(keyword.toLowerCase())
                )

                if (keywordMatch) {
                    return {
                        shouldHandoff: true,
                        targetAgent: handoff.toAgent.name,
                        targetAgentId: handoff.toAgentId,
                        reason: `Keyword matched: ${handoff.keywords.join(', ')}`
                    }
                }
            }
        }

        return null
    }

    /**
     * Simulate tool calls based on intent
     */
    private simulateToolCalls(intent: string): ToolCall[] {
        const allowedTools = (this.agent.allowedTools as string[]) || []

        // Map intents to relevant tools
        const intentToolMap: Record<string, string[]> = {
            appointment: ['checkAvailability', 'confirmAppointment'],
            billing: ['getInvoice', 'processPayment'],
            results: ['getTestResults'],
            status: ['findActiveAppointmentByPhone']
        }

        const relevantTools = intentToolMap[intent] || []

        // Filter to only allowed tools
        const toolsToCall = relevantTools.filter(tool => allowedTools.includes(tool))

        // Simulate tool calls
        return toolsToCall.map(toolName => ({
            name: toolName,
            args: this.generateMockToolArgs(toolName),
            result: { success: true, data: this.generateMockToolResult(toolName) }
        }))
    }

    /**
     * Generate mock arguments for tool calls
     */
    private generateMockToolArgs(toolName: string): Record<string, any> {
        const argTemplates: Record<string, Record<string, any>> = {
            checkAvailability: { date: '2026-01-15', serviceType: 'lab' },
            confirmAppointment: { slotId: 'slot_123', patientPhone: '+91XXXXXXXXXX' },
            getInvoice: { invoiceId: 'INV-12345' },
            processPayment: { amount: 1500, method: 'card' },
            getTestResults: { patientPhone: '+91XXXXXXXXXX' },
            findActiveAppointmentByPhone: { phone: '+91XXXXXXXXXX' }
        }

        return argTemplates[toolName] || {}
    }

    /**
     * Generate mock results for tool calls
     */
    private generateMockToolResult(toolName: string): any {
        const resultTemplates: Record<string, any> = {
            checkAvailability: { available: true, slots: ['10:00 AM', '2:00 PM'] },
            confirmAppointment: { appointmentId: 'apt_789', confirmed: true },
            getInvoice: { amount: 1500, status: 'pending' },
            processPayment: { transactionId: 'txn_456', status: 'success' },
            getTestResults: { ready: true, reportUrl: 'https://example.com/report.pdf' },
            findActiveAppointmentByPhone: { appointmentId: 'apt_123', date: '2026-01-15' }
        }

        return resultTemplates[toolName] || { success: true }
    }

    /**
     * Generate appropriate response based on intent and context
     */
    private generateMockResponse(
        intent: string,
        toolCalls: ToolCall[],
        handoffDecision: HandoffDecision | null
    ): string {
        // If handoff, return handoff message
        if (handoffDecision?.shouldHandoff) {
            return `Let me connect you with our ${handoffDecision.targetAgent} who can better assist you with this.`
        }

        // Generate response based on intent
        const responses: Record<string, string> = {
            greeting: "Hello! I'm here to help you. How can I assist you today?",
            appointment: toolCalls.length > 0
                ? "I can help you book an appointment. I've checked our availability and we have slots available. What date works best for you?"
                : "I can help you with appointments. What would you like to do?",
            billing: toolCalls.length > 0
                ? "I've looked up your billing information. Your current balance is ₹1,500. Would you like to proceed with payment?"
                : "I can help you with billing inquiries. What would you like to know?",
            results: toolCalls.length > 0
                ? "Good news! Your test results are ready. I can send them to you via email or WhatsApp. Which would you prefer?"
                : "I can help you check your test results. May I have your phone number or patient ID?",
            status: "Let me check the status for you. Could you provide more details?",
            help: "I'm here to help! I can assist with appointments, billing, test results, and general inquiries. What do you need help with?",
            general: "I understand. How can I assist you with that?"
        }

        return responses[intent] || responses.general
    }

    /**
     * Get conversation history
     */
    getHistory(): Message[] {
        return this.conversationHistory
    }

    /**
     * Clear conversation history
     */
    clearHistory(): void {
        this.conversationHistory = []
    }
}
