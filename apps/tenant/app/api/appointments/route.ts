import { NextRequest } from "next/server"
import { successResponse, errorResponse, handleApiError, getPaginationParams, getPaginationMeta } from "@/lib/api-utils"
import { createAppointmentSchema } from "@/lib/validations/appointment"
import { auth } from "@/auth"
import { TenantAppointmentService } from "@/lib/services/tenant-appointment-service"

/**
 * GET /api/appointments
 * List all appointments with pagination and filtering
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED")
    }

    const tenantId = session.user.tenantId
    const userRole = session.user.role
    const userId = session.user.id

    const { searchParams } = new URL(request.url)
    const { page, limit } = getPaginationParams(searchParams)

    const status = searchParams.get("status")
    const type = searchParams.get("type")
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")
    const patientId = searchParams.get("patientId")
    const doctorId = searchParams.get("doctorId")

    // Use service to get appointments
    const result = await TenantAppointmentService.findMany(
      tenantId,
      {
        status: status || undefined,
        type: type || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        patientId: patientId || undefined,
        doctorId: doctorId || undefined,
        page,
        limit,
      },
      userRole,
      userId
    )

    return successResponse(result.appointments, getPaginationMeta(result.total, page, limit))
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * POST /api/appointments
 * Create a new appointment
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED")
    }

    const tenantId = session.user.tenantId

    const body = await request.json()
    const validatedData = createAppointmentSchema.parse(body)

    // Use service to create appointment
    const appointment = await TenantAppointmentService.create(tenantId, validatedData)

    return successResponse(appointment)
  } catch (error: any) {
    // Handle conflict errors
    if (error.message?.includes("not available") || error.message?.includes("conflict")) {
      return errorResponse(error.message, 409, "APPOINTMENT_CONFLICT")
    }
    return handleApiError(error)
  }
}
