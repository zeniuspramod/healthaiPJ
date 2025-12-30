import { NextRequest } from 'next/server'
import { getDbClient } from '@/lib/db-client'
import { successResponse, errorResponse, handleApiError, getPaginationParams, getPaginationMeta } from '@/lib/api-utils'
import { createPatientSchema } from '@/lib/validations/patient'
import { auth } from '@/auth'
import { PatientService } from '@healthai/services'

/**
 * GET /api/patients
 * List all patients with pagination and filtering
 */
export async function GET(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }


        const tenantId = session.user.tenantId
        const prisma = await getDbClient()
        const patientService = new PatientService(prisma, tenantId)

        const { searchParams } = new URL(request.url)
        const { page, limit } = getPaginationParams(searchParams)
        const search = searchParams.get('search') || undefined
        const gender = searchParams.get('gender') || undefined
        const bloodType = searchParams.get('bloodType') || undefined

        const result = await patientService.getPatients({
            search,
            gender,
            bloodType,
            page,
            limit
        })

        return successResponse(result.patients, getPaginationMeta(result.total, page, limit))
    } catch (error) {
        return handleApiError(error)
    }
}

/**
 * POST /api/patients
 * Create a new patient with nested related records
 */
export async function POST(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            const { errorResponse } = await import('@/lib/api-utils')
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        const tenantId = session.user.tenantId
        const prisma = await getDbClient()
        const patientService = new PatientService(prisma, tenantId)

        const body = await request.json()

        let validatedData;

        // Handle Fast Track / Walk-in Registration
        if (body.isFastTrack) {
            // For fast track, we manually construct the full payload with defaults
            // to satisfy the strict schema and database constraints
            const fastTrackPayload = {
                ...body,
                // Defaults for missing required fields
                email: body.email || `walkin-${Date.now()}@temp.healthai.com`, // Unique dummy email
                address: body.address || "Walk-in Patient (Address Not Provided)",
                city: body.city || "Local",
                state: body.state || "Unknown",
                zipCode: body.zipCode || "00000",
                country: body.country || "USA",

                // Emergency Contact Defaults
                emergencyContactName: body.emergencyContactName || "Self",
                emergencyContactRelationship: body.emergencyContactRelationship || "Self",
                emergencyContactPhone: body.emergencyContactPhone || body.phone, // Use patient phone as fallback

                // Ensure defaults
                allergies: [],
                familyHistory: [],
                conditions: [],
                insurancePolicies: [],
                consents: []
            }

            validatedData = createPatientSchema.parse(fastTrackPayload)
        } else {
            // Regular strict validation
            validatedData = createPatientSchema.parse(body)
        }

        // Get tenant configuration for MRN generation (passed to service)
        const { TenantConfigService } = await import('@healthai/services')
        const tenantConfig = await TenantConfigService.getConfig(tenantId)

        if (!tenantConfig) {
            const { errorResponse } = await import('@/lib/api-utils')
            return errorResponse('Tenant configuration not found', 404, 'TENANT_CONFIG_NOT_FOUND')
        }

        const tenantName = tenantConfig.tenantName

        // Delegate creation to PatientService
        const patient = await patientService.createPatient(validatedData, tenantName)

        // Send Welcome Message (Async, don't block response)
        try {
            const { PatientCommsService } = await import("@healthai/services")
            // Fire and forget
            PatientCommsService.sendRegistrationWelcome(tenantId, patient).catch(console.error)
        } catch (e) {
            console.error("Failed to init comms", e)
        }

        return successResponse(patient, undefined)
    } catch (error) {
        return handleApiError(error)
    }
}
