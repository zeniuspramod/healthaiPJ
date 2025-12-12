import { dbConnectionManager } from '@/lib/services/database-connection-manager'
import { LicenseValidationService } from '@/lib/services/license-validation-service'
import { IntegrationConfigService } from '@/lib/services/integration-config-service'
import { GeminiProvider } from "@/lib/integrations/providers/gemini"

interface AISchedulerRequest {
    patientId: string
    doctorId?: string
    reasonForVisit: string
    symptoms?: string
    urgency: "routine" | "soon" | "urgent" | "emergency"
    preferredDays?: string[]
    preferredTimes?: string[]
}

interface TimeSlotSuggestion {
    date: Date
    confidence: number
    reason: string
    doctorId: string
    doctorName: string
}

export class AISchedulerService {
    /**
     * Generate AI-powered appointment time slot suggestions
     * CRITICAL: ALL queries include tenantId filter regardless of deployment model
     */
    async generateSuggestions(
        request: AISchedulerRequest,
        tenantId: string
    ): Promise<TimeSlotSuggestion[]> {
        try {
            // Validate AI scheduler license
            const hasAILicense = await LicenseValidationService.hasFeature(tenantId, 'ai-scheduler')
            if (!hasAILicense) {
                throw new Error('AI Scheduler feature is not licensed for this tenant')
            }

            // 1. Fetch available doctors
            const doctors = await this.getAvailableDoctors(
                tenantId,
                request.doctorId,
                request.reasonForVisit
            )

            if (doctors.length === 0) {
                throw new Error("No available doctors found")
            }

            // 2. Get patient history
            const patientHistory = await this.getPatientHistory(request.patientId, tenantId)

            // 3. Get doctor schedules and availability
            const doctorAvailability = await this.getDoctorAvailability(
                doctors.map((d) => d.id),
                request.urgency,
                tenantId
            )

            // 4. Get active LLM integration
            const llmProvider = await this.getActiveLLMProvider(tenantId)

            if (!llmProvider) {
                // Fallback to rule-based scheduling if no LLM available
                return this.generateRuleBasedSuggestions(
                    doctors,
                    doctorAvailability,
                    request.urgency
                )
            }

            // 5. Use LLM to analyze and suggest optimal time slots
            const suggestions = await this.generateLLMSuggestions(
                llmProvider,
                request,
                doctors,
                doctorAvailability,
                patientHistory
            )

            return suggestions
        } catch (error) {
            console.error("AI Scheduler error:", error)
            throw error
        }
    }

    /**
     * Get available doctors based on specialization or specific doctor
     * CRITICAL: ALL queries include tenantId filter regardless of deployment model
     */
    private async getAvailableDoctors(
        tenantId: string,
        doctorId?: string,
        reasonForVisit?: string
    ) {
        // Get database connection for this tenant
        const connection = await dbConnectionManager.getConnection(tenantId)
        const prisma = connection.client

        if (doctorId) {
            const doctor = await prisma.user.findFirst({
                where: {
                    id: doctorId,
                    tenantId, // REQUIRED: Tenant isolation
                    role: "doctor",
                    isActive: true,
                },
            })
            return doctor ? [doctor] : []
        }

        // Get all active doctors with tenant filtering
        return prisma.user.findMany({
            where: {
                tenantId, // REQUIRED: Tenant isolation
                role: "doctor",
                isActive: true,
            },
            take: 5, // Limit to top 5 doctors
        })
    }

    /**
     * Get patient's appointment and medical history
     * CRITICAL: ALL queries include tenantId filter regardless of deployment model
     */
    private async getPatientHistory(patientId: string, tenantId: string) {
        // Get database connection for this tenant
        const connection = await dbConnectionManager.getConnection(tenantId)
        const prisma = connection.client

        const [appointments, patient] = await Promise.all([
            prisma.appointment.findMany({
                where: { 
                    patientId,
                    tenantId, // REQUIRED: Tenant isolation
                },
                orderBy: { appointmentDate: "desc" },
                take: 5,
                include: {
                    doctor: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                        },
                    },
                },
            }),
            prisma.patient.findUnique({
                where: { 
                    id: patientId,
                    tenantId, // REQUIRED: Tenant isolation
                },
                select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    allergies: true,
                    familyHistory: true,
                },
            }),
        ])

        return {
            appointments,
            patient,
        }
    }

    /**
     * Get doctor availability for the next 2 weeks
     * CRITICAL: ALL queries include tenantId filter regardless of deployment model
     */
    private async getDoctorAvailability(
        doctorIds: string[],
        urgency: string,
        tenantId: string
    ) {
        // Get database connection for this tenant
        const connection = await dbConnectionManager.getConnection(tenantId)
        const prisma = connection.client
        const now = new Date()
        const endDate = new Date()

        // Adjust date range based on urgency
        switch (urgency) {
            case "emergency":
                endDate.setHours(now.getHours() + 24)
                break
            case "urgent":
                endDate.setDate(now.getDate() + 2)
                break
            case "soon":
                endDate.setDate(now.getDate() + 7)
                break
            default: // routine
                endDate.setDate(now.getDate() + 14)
        }

        // Get existing appointments for these doctors with tenant filtering
        const existingAppointments = await prisma.appointment.findMany({
            where: {
                doctorId: { in: doctorIds },
                tenantId, // REQUIRED: Tenant isolation
                appointmentDate: {
                    gte: now,
                    lte: endDate,
                },
                status: {
                    in: ["scheduled", "confirmed", "in-progress"],
                },
            },
            orderBy: { appointmentDate: "asc" },
        })

        return {
            doctorIds,
            existingAppointments,
            startDate: now,
            endDate,
        }
    }

    /**
     * Get active LLM provider integration using new integration service
     */
    private async getActiveLLMProvider(tenantId: string) {
        // Try to get Gemini integration first
        const geminiIntegration = await IntegrationConfigService.getIntegration(tenantId, 'gemini')
        if (geminiIntegration && geminiIntegration.isActive) {
            return new GeminiProvider({
                apiKey: geminiIntegration.config.apiKey || "",
                model: geminiIntegration.config.model || "gemini-1.5-flash",
            })
        }

        // Try OpenAI integration
        const openaiIntegration = await IntegrationConfigService.getIntegration(tenantId, 'openai')
        if (openaiIntegration && openaiIntegration.isActive) {
            // Add OpenAI provider support here if needed
            // return new OpenAIProvider(openaiIntegration.config)
        }

        return null
    }

    /**
     * Generate suggestions using LLM
     */
    private async generateLLMSuggestions(
        llmProvider: GeminiProvider,
        request: AISchedulerRequest,
        doctors: any[],
        availability: any,
        patientHistory: any
    ): Promise<TimeSlotSuggestion[]> {
        const prompt = this.constructSchedulingPrompt(
            request,
            doctors,
            availability,
            patientHistory
        )

        try {
            const response = await llmProvider.generateContent(prompt, {
                maxTokens: 2000,
                temperature: 0.7,
            })

            // Parse LLM response
            const suggestions = this.parseLLMResponse(response, doctors)
            return suggestions
        } catch (error) {
            console.error("LLM generation failed, falling back to rule-based:", error)
            return this.generateRuleBasedSuggestions(
                doctors,
                availability,
                request.urgency
            )
        }
    }

    /**
     * Construct prompt for LLM
     */
    private constructSchedulingPrompt(
        request: AISchedulerRequest,
        doctors: any[],
        availability: any,
        patientHistory: any
    ): string {
        return `You are an AI medical appointment scheduler. Analyze the following information and suggest the 3 best appointment time slots.

PATIENT REQUEST:
- Reason for visit: ${request.reasonForVisit}
- Symptoms: ${request.symptoms || "None specified"}
- Urgency: ${request.urgency}

AVAILABLE DOCTORS:
${doctors.map((d, i) => `${i + 1}. Dr. ${d.firstName} ${d.lastName} (ID: ${d.id})`).join("\n")}

PATIENT HISTORY:
- Previous appointments: ${patientHistory.appointments.length}
${patientHistory.appointments.slice(0, 3).map((a: any) =>
            `  - ${new Date(a.appointmentDate).toLocaleDateString()} with Dr. ${a.doctor.lastName}`
        ).join("\n")}

EXISTING APPOINTMENTS (to avoid):
${availability.existingAppointments.map((a: any) =>
            `- ${new Date(a.appointmentDate).toISOString()} (Doctor ID: ${a.doctorId}, Duration: ${a.duration}min)`
        ).join("\n")}

SCHEDULING WINDOW:
- Start: ${availability.startDate.toISOString()}
- End: ${availability.endDate.toISOString()}

INSTRUCTIONS:
1. Suggest 3 optimal time slots within the scheduling window
2. Avoid conflicts with existing appointments (consider 30min buffer)
3. Consider typical working hours (9 AM - 5 PM on weekdays)
4. For urgent cases, prioritize earlier slots
5. Consider patient's previous appointment patterns if available

Respond ONLY with valid JSON in this exact format:
{
  "suggestions": [
    {
      "dateTime": "ISO 8601 date string",
      "doctorId": "doctor ID",
      "confidence": 0-100,
      "reason": "brief explanation"
    }
  ]
}

Example:
{
  "suggestions": [
    {
      "dateTime": "2025-12-05T09:00:00.000Z",
      "doctorId": "doc123",
      "confidence": 95,
      "reason": "Earliest available slot with preferred doctor"
    }
  ]
}`
    }

    /**
     * Parse LLM response into suggestions
     */
    private parseLLMResponse(
        response: string,
        doctors: any[]
    ): TimeSlotSuggestion[] {
        try {
            // Extract JSON from response (LLM might add extra text)
            const jsonMatch = response.match(/\{[\s\S]*\}/)
            if (!jsonMatch) {
                throw new Error("No JSON found in response")
            }

            const parsed = JSON.parse(jsonMatch[0])
            const suggestions: TimeSlotSuggestion[] = []

            for (const suggestion of parsed.suggestions || []) {
                const doctor = doctors.find((d) => d.id === suggestion.doctorId)
                if (!doctor) continue

                suggestions.push({
                    date: new Date(suggestion.dateTime),
                    confidence: suggestion.confidence,
                    reason: suggestion.reason,
                    doctorId: doctor.id,
                    doctorName: `Dr. ${doctor.firstName} ${doctor.lastName}`,
                })
            }

            return suggestions.slice(0, 3) // Return top 3
        } catch (error) {
            console.error("Failed to parse LLM response:", error)
            throw new Error("Invalid LLM response format")
        }
    }

    /**
     * Fallback rule-based scheduling when LLM is not available
     */
    private generateRuleBasedSuggestions(
        doctors: any[],
        availability: any,
        urgency: string
    ): TimeSlotSuggestion[] {
        const suggestions: TimeSlotSuggestion[] = []
        const now = new Date()

        // Generate time slots based on urgency
        const slotsToGenerate = urgency === "emergency" ? 3 : urgency === "urgent" ? 5 : 10

        for (let i = 0; i < slotsToGenerate && suggestions.length < 3; i++) {
            const slotDate = new Date(now)

            // Add days based on iteration
            slotDate.setDate(slotDate.getDate() + Math.floor(i / 2))

            // Set time (morning or afternoon)
            if (i % 2 === 0) {
                slotDate.setHours(9, 0, 0, 0) // 9 AM
            } else {
                slotDate.setHours(14, 0, 0, 0) // 2 PM
            }

            // Check if slot conflicts with existing appointments
            const hasConflict = availability.existingAppointments.some((apt: any) => {
                const aptDate = new Date(apt.appointmentDate)
                const timeDiff = Math.abs(slotDate.getTime() - aptDate.getTime())
                return timeDiff < 60 * 60 * 1000 // Within 1 hour
            })

            if (!hasConflict && slotDate > now) {
                const doctor = doctors[suggestions.length % doctors.length]
                suggestions.push({
                    date: slotDate,
                    confidence: 75 - i * 5, // Decreasing confidence
                    reason: i === 0
                        ? "Earliest available slot"
                        : `Alternative slot on ${slotDate.toLocaleDateString()}`,
                    doctorId: doctor.id,
                    doctorName: `Dr. ${doctor.firstName} ${doctor.lastName}`,
                })
            }
        }

        return suggestions
    }
}
