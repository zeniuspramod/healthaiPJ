import { NextRequest } from 'next/server'
import { getDbClient } from '@/lib/db-client'
import { successResponse, errorResponse, handleApiError, getPaginationParams, getPaginationMeta } from '@/lib/api-utils'
import { createPatientSchema } from '@/lib/validations/patient'
import { auth } from '@/auth'
import { generateMRN, isMRNUnique, isValidMRNFormat } from '@/lib/utils/mrn-generator'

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

        const { searchParams } = new URL(request.url)
        const { page, limit } = getPaginationParams(searchParams)
        const search = searchParams.get('search') || ''
        const gender = searchParams.get('gender') || undefined
        const bloodType = searchParams.get('bloodType') || undefined

        // Build where clause
        const where: any = {
            tenantId,
        }

        if (search) {
            where.OR = [
                { firstName: { contains: search, mode: 'insensitive' } },
                { lastName: { contains: search, mode: 'insensitive' } },
                { mrn: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
            ]
        }

        if (gender) {
            where.gender = gender
        }

        if (bloodType) {
            where.bloodType = bloodType
        }

        const total = await prisma.patient.count({ where })
        const patients = await prisma.patient.findMany({
            where,
            skip: (page - 1) * limit,
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: {
                conditions: {
                    where: { status: 'active' },
                    select: { name: true }
                }
            }
        })

        return successResponse(patients, getPaginationMeta(total, page, limit))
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
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        const tenantId = session.user.tenantId
        const prisma = await getDbClient()

        const body = await request.json()
        const validatedData = createPatientSchema.parse(body)

        // Get tenant configuration for MRN generation
        const { TenantConfigService } = await import('@/lib/services/tenant-config-service')
        const tenantConfig = await TenantConfigService.getConfig(tenantId)
        
        if (!tenantConfig) {
            return errorResponse('Tenant configuration not found', 404, 'TENANT_CONFIG_NOT_FOUND')
        }

        const tenantName = tenantConfig.tenantName

        // Generate or validate MRN (Medical Record Number)
        let mrn: string

        if (validatedData.mrn) {
            // If MRN is provided, validate format and uniqueness
            if (!isValidMRNFormat(validatedData.mrn)) {
                return errorResponse(
                    'Invalid MRN format. Expected format: XXX-NNNNNN (e.g., HSP-000001)',
                    400,
                    'INVALID_MRN_FORMAT'
                )
            }

            const isUnique = await isMRNUnique(validatedData.mrn)
            if (!isUnique) {
                return errorResponse(
                    'MRN already exists. Please use a unique MRN.',
                    409,
                    'DUPLICATE_MRN'
                )
            }

            mrn = validatedData.mrn
        } else {
            // Auto-generate MRN with tenant-specific prefix
            mrn = await generateMRN(tenantId, tenantName)

            // Double-check uniqueness (race condition protection)
            let attempts = 0
            while (!(await isMRNUnique(mrn)) && attempts < 5) {
                mrn = await generateMRN(tenantId, tenantName)
                attempts++
            }

            if (attempts >= 5) {
                return errorResponse(
                    'Failed to generate unique MRN after multiple attempts',
                    500,
                    'MRN_GENERATION_FAILED'
                )
            }
        }

        // Destructure to separate relations from scalars
        const {
            conditions,
            insurancePolicies,
            consents,
            documents,
            lifestyle,
            socialDeterminants,
            mentalHealthAssessments,
            careGaps,
            journeyStages,
            symptomLogs,
            reminders,
            familyHistory,
            ...patientData
        } = validatedData

        const patient = await prisma.patient.create({
            data: {
                ...patientData,
                mrn,
                tenantId,
                dateOfBirth: new Date(patientData.dateOfBirth),
                familyHistory: familyHistory ? JSON.stringify(familyHistory) : undefined,

                // Nested creates for related entities
                conditions: conditions?.length
                    ? {
                        create: conditions.map((c: any) => ({
                            ...c,
                            tenantId,
                            diagnosedDate: c.diagnosedDate ? new Date(c.diagnosedDate) : undefined,
                        }))
                    }
                    : undefined,
                insurancePolicies: insurancePolicies?.length
                    ? {
                        create: insurancePolicies.map((i: any) => ({
                            ...i,
                            tenantId,
                            startDate: i.startDate ? new Date(i.startDate) : undefined,
                            endDate: i.endDate ? new Date(i.endDate) : undefined,
                        }))
                    }
                    : undefined,
                consents: consents?.length
                    ? {
                        create: consents.map((c: any) => ({
                            ...c,
                            tenantId,
                            grantedDate: c.grantedDate ? new Date(c.grantedDate) : new Date(),
                        }))
                    }
                    : undefined,
                documents: documents?.length
                    ? {
                        create: documents.map((d: any) => ({
                            ...d,
                            tenantId,
                        }))
                    }
                    : undefined,
                lifestyle: lifestyle ? { create: lifestyle } : undefined,
                socialDeterminants: socialDeterminants ? { create: socialDeterminants } : undefined,
                mentalHealthAssessments: mentalHealthAssessments?.length
                    ? { create: mentalHealthAssessments.map((m: any) => ({ ...m, assessmentDate: new Date(m.assessmentDate) })) }
                    : undefined,
                careGaps: careGaps?.length
                    ? { create: careGaps.map((c: any) => ({ ...c, dueDate: c.dueDate ? new Date(c.dueDate) : undefined })) }
                    : undefined,
                journeyStages: journeyStages?.length
                    ? { create: journeyStages.map((j: any) => ({ ...j, startDate: new Date(j.startDate), endDate: j.endDate ? new Date(j.endDate) : undefined })) }
                    : undefined,
                symptomLogs: symptomLogs?.length
                    ? { create: symptomLogs.map((s: any) => ({ ...s, onset: new Date(s.onset) })) }
                    : undefined,
                reminders: reminders?.length
                    ? { create: reminders.map((r: any) => ({ ...r, dueDate: new Date(r.dueDate) })) }
                    : undefined,
            },
        })

        return successResponse(patient, undefined)
    } catch (error) {
        return handleApiError(error)
    }
}
