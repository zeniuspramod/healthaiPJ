import { NextRequest } from "next/server"
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils"
import { updateStaffSchema } from "@/lib/validations/staff"
import { auth } from "@/auth"
import { TenantStaffService } from "@/lib/services/tenant-staff-service"

/**
 * GET /api/staff/[id]
 * Get a single staff member by ID
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const session = await auth()
    if (!session?.user) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED")
    }

    // Call service to get staff member with relations
    const staffMember = await TenantStaffService.findByIdWithRelations(session.user.tenantId, id, {
      includeCertifications: true,
      includeLeaveRequests: true,
      includeAttendances: true,
      includeShifts: true,
      includeUser: true,
    })

    if (!staffMember) {
      return errorResponse("Staff member not found", 404, "NOT_FOUND")
    }

    return successResponse(staffMember, undefined)
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * PUT /api/staff/[id]
 * Update a staff member
 */
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const session = await auth()
    if (!session?.user) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED")
    }

    // Only admins can update staff
    if (session.user.role !== "admin") {
      return errorResponse("Forbidden: Only admins can update staff members", 403, "FORBIDDEN")
    }

    const body = await request.json()
    const validatedData = updateStaffSchema.parse(body)

    // Prepare update data for service
    const updateData: any = {}

    // Staff fields
    if (validatedData.firstName !== undefined) updateData.firstName = validatedData.firstName
    if (validatedData.lastName !== undefined) updateData.lastName = validatedData.lastName
    if (validatedData.phone !== undefined) updateData.phone = validatedData.phone
    if (validatedData.department !== undefined) updateData.departmentId = validatedData.department
    if (validatedData.position !== undefined) updateData.position = validatedData.position
    if (validatedData.specialization !== undefined) updateData.specialization = validatedData.specialization
    if (validatedData.licenseNumber !== undefined) updateData.licenseNumber = validatedData.licenseNumber
    if (validatedData.licenseExpiry !== undefined)
      updateData.licenseExpiry = validatedData.licenseExpiry ? new Date(validatedData.licenseExpiry) : undefined
    if (validatedData.qualifications !== undefined) updateData.qualifications = validatedData.qualifications.join(", ")
    if (validatedData.experience !== undefined) updateData.experience = validatedData.experience.toString()
    if (validatedData.employmentType !== undefined) updateData.employmentType = validatedData.employmentType
    if (validatedData.salary !== undefined) updateData.salary = validatedData.salary
    if (validatedData.emergencyContactName !== undefined)
      updateData.emergencyContactName = validatedData.emergencyContactName
    if (validatedData.emergencyContactRelationship !== undefined)
      updateData.emergencyContactRelationship = validatedData.emergencyContactRelationship
    if (validatedData.emergencyContactPhone !== undefined)
      updateData.emergencyContactPhone = validatedData.emergencyContactPhone
    if (validatedData.address !== undefined) updateData.address = validatedData.address
    if (validatedData.dateOfBirth !== undefined) updateData.dateOfBirth = new Date(validatedData.dateOfBirth)
    if (validatedData.bloodType !== undefined) updateData.bloodType = validatedData.bloodType
    if (validatedData.skills !== undefined) updateData.skills = validatedData.skills
    if (validatedData.languages !== undefined) updateData.languages = validatedData.languages

    // Handle status based on isActive
    if (validatedData.isActive !== undefined) {
      updateData.status = validatedData.isActive ? "active" : "inactive"
    }

    // Call service to update staff member
    const updatedStaff = await TenantStaffService.update(session.user.tenantId, id, updateData)

    return successResponse(updatedStaff, undefined)
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * DELETE /api/staff/[id]
 * Delete a staff member (soft delete by setting status to inactive)
 */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const session = await auth()
    if (!session?.user) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED")
    }

    // Only admins can delete staff
    if (session.user.role !== "admin") {
      return errorResponse("Forbidden: Only admins can delete staff members", 403, "FORBIDDEN")
    }

    // Call service to soft delete staff member
    await TenantStaffService.delete(session.user.tenantId, id)

    return successResponse({ message: "Staff member deactivated successfully" }, undefined)
  } catch (error) {
    return handleApiError(error)
  }
}
