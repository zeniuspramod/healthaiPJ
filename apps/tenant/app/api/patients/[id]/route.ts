import { NextRequest } from "next/server"
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils"
import { updatePatientSchema } from "@/lib/validations/patient"
import { auth } from "@/auth"
import { TenantPatientService } from "@/lib/services/tenant-patient-service"

/**
 * GET /api/patients/[id]
 * Get a single patient by ID
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED")
    }

    const { id } = await params
    const tenantId = session.user.tenantId

    const patient = await TenantPatientService.findByIdWithRelations(tenantId, id, {
      includeConditions: true,
      includeInsurance: true,
      includeConsents: true,
      includeDocuments: true,
      includeAppointments: true,
      includeMedicalRecords: true,
      includeTreatmentPlans: true,
      includeSurgeries: true,
      includeAdmissions: true,
      includeOutpatientVisits: true,
      includeInvoices: true,
      includePrescriptions: true,
      includeLabOrders: true,
      includeSymptomLogs: true,
      includeSurveyResponses: true,
      includeLifestyle: true,
      includeSocialDeterminants: true,
      includeMentalHealthAssessments: true,
      includeCareGaps: true,
      includeJourneyStages: true,
      includeReminders: true,
      includeVitalSigns: true,
      includeAIInsights: true,
    })

    if (!patient) {
      return errorResponse("Patient not found", 404, "NOT_FOUND")
    }

    return successResponse(patient)
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * PUT /api/patients/[id]
 * Update a patient
 */
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED")
    }

    const { id } = await params
    const tenantId = session.user.tenantId
    const body = await request.json()
    const validatedData = updatePatientSchema.parse(body)

    const updatedPatient = await TenantPatientService.update(tenantId, id, validatedData)

    return successResponse(updatedPatient)
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * PATCH /api/patients/[id]
 * Partially update a patient (for Family History, Communication Preferences, etc.)
 */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED")
    }

    const { id } = await params
    const tenantId = session.user.tenantId
    const body = await request.json()

    // Validate partial update data
    const validatedData = updatePatientSchema.partial().parse(body)

    // Update patient with partial data
    const updatedPatient = await TenantPatientService.update(tenantId, id, validatedData)

    return successResponse(updatedPatient)
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * DELETE /api/patients/[id]
 * Delete a patient
 */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED")
    }

    const { id } = await params
    const tenantId = session.user.tenantId

    await TenantPatientService.delete(tenantId, id)

    return successResponse({ message: "Patient deleted successfully" })
  } catch (error) {
    return handleApiError(error)
  }
}
