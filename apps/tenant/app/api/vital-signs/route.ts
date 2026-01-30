import { NextRequest, NextResponse } from "next/server"
import { getDbClient } from "@/lib/db-client"
import { auth } from "@/auth"
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils"

/**
 * GET /api/vital-signs
 * Get vital signs for a patient
 */
export async function GET(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return errorResponse("Unauthorized", 401, "UNAUTHORIZED")
        }

        const { searchParams } = new URL(request.url)
        const patientId = searchParams.get("patientId")
        const limit = parseInt(searchParams.get("limit") || "50")
        const days = parseInt(searchParams.get("days") || "30")

        if (!patientId) {
            return errorResponse("Patient ID is required", 400, "VALIDATION_ERROR")
        }

        // Calculate date range
        const startDate = new Date()
        startDate.setDate(startDate.getDate() - days)

        const db = await getDbClient();

        const vitalSigns = await db.vitalSign.findMany({
            where: {
                patientId,
                tenantId: session.user.tenantId,
                recordedAt: {
                    gte: startDate
                }
            },
            orderBy: {
                recordedAt: "desc"
            },
            take: limit
        })

        return successResponse(vitalSigns)
    } catch (error) {
        return handleApiError(error)
    }
}

/**
 * POST /api/vital-signs
 * Create a new vital sign record
 */
export async function POST(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return errorResponse("Unauthorized", 401, "UNAUTHORIZED")
        }

        const body = await request.json()
        const {
            patientId,
            bloodPressureSystolic,
            bloodPressureDiastolic,
            heartRate,
            temperature,
            weight,
            height,
            oxygenSaturation,
            painLevel,
            respiratoryRate,
            notes,
            recordedAt
        } = body

        if (!patientId) {
            return errorResponse("Patient ID is required", 400, "VALIDATION_ERROR")
        }

        // Calculate BMI if weight and height provided
        let bmi = null
        if (weight && height) {
            // BMI = weight (kg) / (height (m))^2
            const heightInMeters = height / 100
            bmi = parseFloat((weight / (heightInMeters * heightInMeters)).toFixed(2))
        }

        const db = await getDbClient();

        const vitalSign = await db.vitalSign.create({
            data: {
                tenantId: session.user.tenantId,
                patientId,
                bloodPressureSystolic: bloodPressureSystolic ? parseInt(bloodPressureSystolic) : null,
                bloodPressureDiastolic: bloodPressureDiastolic ? parseInt(bloodPressureDiastolic) : null,
                heartRate: heartRate ? parseInt(heartRate) : null,
                temperature: temperature ? parseFloat(temperature) : null,
                weight: weight ? parseFloat(weight) : null,
                height: height ? parseFloat(height) : null,
                bmi,
                oxygenSaturation: oxygenSaturation ? parseInt(oxygenSaturation) : null,
                painLevel: painLevel ? parseInt(painLevel) : null,
                respiratoryRate: respiratoryRate ? parseInt(respiratoryRate) : null,
                recordedBy: session.user.id,
                recordedByName: session.user.name || session.user.email,
                notes,
                recordedAt: recordedAt ? new Date(recordedAt) : new Date()
            }
        })

        return successResponse(vitalSign)
    } catch (error) {
        return handleApiError(error)
    }
}
