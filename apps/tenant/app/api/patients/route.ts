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
        let tenantConfig = await TenantConfigService.getConfig(tenantId)

        // If tenant config doesn't exist, create a minimal one for development
        if (!tenantConfig) {
            console.log(`[PATIENT API] Tenant configuration not found for ${tenantId}, creating minimal config...`)
            
            try {
                // Create minimal tenant configuration using session data
                const superAdminApiUrl = process.env.SUPER_ADMIN_API_URL
                const superAdminApiKey = process.env.SUPER_ADMIN_API_KEY
                
                if (!superAdminApiUrl || !superAdminApiKey) {
                    console.error('[PATIENT API] SUPER_ADMIN_API_URL or SUPER_ADMIN_API_KEY not configured')
                    return errorResponse('Server configuration error', 500, 'CONFIG_ERROR')
                }
                
                const createConfigData = {
                    tenantId: tenantId,
                    tenantName: session.user.tenantName || 'Default Tenant',
                    deploymentModel: (session.user.deploymentModel as 'shared' | 'isolated') || 'shared',
                    superAdminApiUrl,
                    superAdminApiKey,
                    timezone: 'UTC',
                    workingHoursStart: '09:00',
                    workingHoursEnd: '17:00',
                    appointmentDuration: 30,
                    databaseConnectionString: undefined
                }
                
                tenantConfig = await TenantConfigService.createConfig(createConfigData)
                console.log(`[PATIENT API] Created tenant configuration for ${tenantId}`)
            } catch (createError) {
                console.error(`[PATIENT API] Failed to create tenant configuration:`, createError)
                
                // Fallback: use session data directly
                tenantConfig = {
                    tenantName: session.user.tenantName || 'Default Tenant'
                } as any
                console.log(`[PATIENT API] Using fallback tenant name: ${tenantConfig?.tenantName}`)
            }
        }

        const tenantName = tenantConfig?.tenantName || 'Default Tenant'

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
