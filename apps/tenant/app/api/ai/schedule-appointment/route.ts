import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { AISchedulerService } from "@/lib/services/ai-scheduler-service"
import { createAppointment } from "@/lib/hooks/use-appointments"
import { getDbClient } from "@/lib/db-client"

/**
 * POST /api/ai/schedule-appointment
 * Generate AI-powered appointment suggestions or create appointment from suggestion
 */
export async function POST(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 }
            )
        }

        const prisma = await getDbClient();        const body = await request.json()
        const { action, ...data } = body

        const schedulerService = new AISchedulerService()

        // Generate suggestions
        if (action === "generate" || !action) {
            const { patientId, doctorId, reasonForVisit, symptoms, urgency } = data

            if (!patientId || !reasonForVisit || !urgency) {
                return NextResponse.json(
                    { error: "Missing required fields: patientId, reasonForVisit, urgency" },
                    { status: 400 }
                )
            }

            const suggestions = await schedulerService.generateSuggestions(
                {
                    patientId,
                    doctorId,
                    reasonForVisit,
                    symptoms,
                    urgency,
                },
                session.user.tenantId
            )

            return NextResponse.json({
                success: true,
                suggestions,
            })
        }

        // Create appointment from selected suggestion
        if (action === "create") {
            const {
                patientId,
                doctorId,
                appointmentDate,
                reasonForVisit,
                symptoms,
                duration = 30,
                type = "consultation",
                metadata,
            } = data

            if (!patientId || !doctorId || !appointmentDate || !reasonForVisit) {
                return NextResponse.json(
                    { error: "Missing required fields for appointment creation" },
                    { status: 400 }
                )
            }

            // Create the appointment with metadata for AI scheduler tracking
            const appointment = await prisma.appointment.create({
                data: {
                    tenantId: session.user.tenantId,
                    patientId,
                    doctorId,
                    appointmentDate: new Date(appointmentDate),
                    duration,
                    type,
                    status: "scheduled",
                    reasonForVisit,
                    notes: symptoms ? `Symptoms: ${symptoms}` : undefined,
                    metadata: metadata || undefined, // Store AI scheduler metadata
                },
                include: {
                    patient: true,
                    doctor: true,
                },
            })

            // Send notification
            try {
                // Shared service import handled at top level or here if dynamic is preferred, but cleaner to just call the static method
                const { AppointmentNotificationService } = await import('@healthai/services')
                await AppointmentNotificationService.sendAppointmentConfirmationEmail(appointment.id, session.user.tenantId)
            } catch (error) {
                console.error('Failed to send appointment notification:', error)
            }

            return NextResponse.json({
                success: true,
                appointment,
            })
        }

        return NextResponse.json(
            { error: "Invalid action. Use 'generate' or 'create'" },
            { status: 400 }
        )
    } catch (error: any) {
        console.error("AI Scheduler error:", error)
        return NextResponse.json(
            { error: error.message || "Failed to process request" },
            { status: 500 }
        )
    }
}
