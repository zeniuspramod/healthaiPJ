import { NextRequest } from 'next/server'
import { getDbClient } from '@/lib/db-client'
import { successResponse, errorResponse, handleApiError } from '@/lib/api-utils'
import { updateStaffSchema } from '@/lib/validations/staff'
import { auth } from '@/auth'

/**
 * GET /api/staff/[id]
 * Get a single staff member by ID
 */
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const session = await auth()
        if (!session?.user) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        // Get tenant-aware database client
        const db = await getDbClient()

        const staffMember = await db.staffMember.findUnique({
            where: {
                id,
                tenantId: session.user.tenantId,
            },
            include: {
                certifications: {
                    orderBy: { expiryDate: 'asc' }
                },
                leaveRequests: {
                    orderBy: { createdAt: 'desc' },
                    take: 10,
                },
                attendances: {
                    orderBy: { date: 'desc' },
                    take: 30,
                },
                shifts: {
                    orderBy: { shiftDate: 'desc' },
                    take: 10,
                }
            }
        })

        if (!staffMember) {
            return errorResponse('Staff member not found', 404, 'NOT_FOUND')
        }

        // Fetch user data
        let user = null
        if (staffMember.userId) {
            user = await db.user.findUnique({
                where: { id: staffMember.userId },
                select: {
                    id: true,
                    email: true,
                    firstName: true,
                    lastName: true,
                    role: true,
                    phone: true,
                    avatar: true,
                    isActive: true,
                }
            })
        }

        return successResponse({
            ...staffMember,
            user,
        }, undefined)
    } catch (error) {
        return handleApiError(error)
    }
}

/**
 * PUT /api/staff/[id]
 * Update a staff member
 */
export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const session = await auth()
        if (!session?.user) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        // Only admins can update staff
        if (session.user.role !== 'admin') {
            return errorResponse('Forbidden: Only admins can update staff members', 403, 'FORBIDDEN')
        }

        // Get tenant-aware database client
        const db = await getDbClient()

        const body = await request.json()
        const validatedData = updateStaffSchema.parse(body)

        // Check if staff member exists
        const existingStaff = await db.staffMember.findUnique({
            where: {
                id,
                tenantId: session.user.tenantId,
            }
        })

        if (!existingStaff) {
            return errorResponse('Staff member not found', 404, 'NOT_FOUND')
        }

        // Separate user fields from staff fields
        const userFields: any = {}
        const staffFields: any = {}

        // User fields
        if (validatedData.firstName !== undefined) {
            userFields.firstName = validatedData.firstName
            staffFields.firstName = validatedData.firstName
        }
        if (validatedData.lastName !== undefined) {
            userFields.lastName = validatedData.lastName
            staffFields.lastName = validatedData.lastName
        }
        if (validatedData.phone !== undefined) {
            userFields.phone = validatedData.phone
            staffFields.phone = validatedData.phone
        }
        if (validatedData.avatar !== undefined) userFields.avatar = validatedData.avatar
        if (validatedData.isActive !== undefined) userFields.isActive = validatedData.isActive

        // Staff fields
        if (validatedData.department !== undefined) staffFields.departmentId = validatedData.department
        if (validatedData.position !== undefined) staffFields.position = validatedData.position
        if (validatedData.specialization !== undefined) staffFields.specialization = validatedData.specialization
        if (validatedData.licenseNumber !== undefined) staffFields.licenseNumber = validatedData.licenseNumber
        if (validatedData.licenseExpiry !== undefined) staffFields.licenseExpiry = validatedData.licenseExpiry ? new Date(validatedData.licenseExpiry) : null
        if (validatedData.qualifications !== undefined) staffFields.qualifications = validatedData.qualifications.join(', ')
        if (validatedData.experience !== undefined) staffFields.experience = validatedData.experience.toString()
        if (validatedData.employmentType !== undefined) staffFields.employmentType = validatedData.employmentType
        if (validatedData.salary !== undefined) staffFields.salary = validatedData.salary
        if (validatedData.emergencyContactName !== undefined) staffFields.emergencyContactName = validatedData.emergencyContactName
        if (validatedData.emergencyContactRelationship !== undefined) staffFields.emergencyContactRelationship = validatedData.emergencyContactRelationship
        if (validatedData.emergencyContactPhone !== undefined) staffFields.emergencyContactPhone = validatedData.emergencyContactPhone
        if (validatedData.address !== undefined) staffFields.address = validatedData.address
        if (validatedData.dateOfBirth !== undefined) staffFields.dateOfBirth = new Date(validatedData.dateOfBirth)
        if (validatedData.bloodType !== undefined) staffFields.bloodType = validatedData.bloodType
        if (validatedData.skills !== undefined) staffFields.skills = validatedData.skills
        if (validatedData.languages !== undefined) staffFields.languages = validatedData.languages
        if (validatedData.performanceRating !== undefined) staffFields.performanceRating = validatedData.performanceRating
        if (validatedData.lastReviewDate !== undefined) staffFields.lastReviewDate = new Date(validatedData.lastReviewDate)

        // Update in transaction
        const result = await db.$transaction(async (tx) => {
            // Update user if there are user fields
            if (Object.keys(userFields).length > 0 && existingStaff.userId) {
                await tx.user.update({
                    where: { id: existingStaff.userId },
                    data: userFields,
                })
            }

            // Update staff member if there are staff fields
            if (Object.keys(staffFields).length > 0) {
                await tx.staffMember.update({
                    where: { id },
                    data: staffFields,
                })
            }

            // Fetch updated data
            const updatedStaff = await tx.staffMember.findUnique({
                where: { id },
            })

            let updatedUser = null
            if (existingStaff.userId) {
                updatedUser = await tx.user.findUnique({
                    where: { id: existingStaff.userId },
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        role: true,
                        phone: true,
                        avatar: true,
                        isActive: true,
                    }
                })
            }

            return { staff: updatedStaff, user: updatedUser }
        })

        return successResponse({
            ...result.staff,
            user: result.user,
        }, undefined)
    } catch (error) {
        return handleApiError(error)
    }
}

/**
 * DELETE /api/staff/[id]
 * Delete a staff member (soft delete by setting isActive to false)
 */
export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const session = await auth()
        if (!session?.user) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        // Only admins can delete staff
        if (session.user.role !== 'admin') {
            return errorResponse('Forbidden: Only admins can delete staff members', 403, 'FORBIDDEN')
        }

        // Get tenant-aware database client
        const db = await getDbClient()

        // Check if staff member exists
        const existingStaff = await db.staffMember.findUnique({
            where: {
                id,
                tenantId: session.user.tenantId,
            }
        })

        if (!existingStaff) {
            return errorResponse('Staff member not found', 404, 'NOT_FOUND')
        }

        // Soft delete by setting user as inactive
        if (existingStaff.userId) {
            await db.user.update({
                where: { id: existingStaff.userId },
                data: { isActive: false },
            })
        }

        return successResponse({ message: 'Staff member deactivated successfully' }, undefined)
    } catch (error) {
        return handleApiError(error)
    }
}
