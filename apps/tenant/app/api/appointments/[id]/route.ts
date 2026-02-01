import { NextRequest, NextResponse } from "next/server"
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils"
import { updateAppointmentSchema } from "@/lib/validations/appointment"
import { auth } from "@/auth"
import { TenantAppointmentService } from "@/lib/services/tenant-appointment-service"

/**
 * GET /api/appointments/[id]
 * Get a single appointment by ID
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED")
    }

    const { id } = await params
    const tenantId = session.user.tenantId

    // Use service to get appointment
    const appointment = await TenantAppointmentService.findById(tenantId, id)

    if (!appointment) {
      return errorResponse("Appointment not found", 404, "NOT_FOUND")
    }

    return successResponse(appointment)
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * PUT /api/appointments/[id]
 * Update an appointment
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
    const validatedData = updateAppointmentSchema.parse(body)

    // Use service to update appointment
    const updatedAppointment = await TenantAppointmentService.update(tenantId, id, validatedData)

    if (!updatedAppointment) {
      return errorResponse("Appointment not found", 404, "NOT_FOUND")
    }

    return successResponse(updatedAppointment)
  } catch (error: any) {
    // Handle conflict errors
    if (error.message?.includes("not available") || error.message?.includes("conflict")) {
      return errorResponse(error.message, 409, "APPOINTMENT_CONFLICT")
    }
    // Handle not found errors
    if (error.message?.includes("not found")) {
      return errorResponse(error.message, 404, "NOT_FOUND")
    }
    return handleApiError(error)
  }
}

/**
 * DELETE /api/appointments/[id]
 * Delete (cancel) an appointment
 */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED")
    }

    const { id } = await params
    const tenantId = session.user.tenantId

    // Use service to delete appointment
    const result = await TenantAppointmentService.delete(tenantId, id)

    return successResponse(result)
  } catch (error: any) {
    // Handle not found errors
    if (error.message?.includes("not found")) {
      return errorResponse(error.message, 404, "NOT_FOUND")
    }
    return handleApiError(error)
  }
}
