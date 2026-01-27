import { NextRequest } from "next/server"
import prisma from "@/lib/db"
import { successResponse, errorResponse, handleApiError, getPaginationParams, getPaginationMeta } from "@/lib/api-utils"
import { createStaffSchema, staffQuerySchema } from "@/lib/validations/staff"
import { auth } from "@/auth"
import { UserCreationService } from "@healthai/services"
import bcrypt from "bcryptjs"
import { z } from "zod"

/**
 * GET /api/staff
 * List all staff members with pagination and filtering
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED")
    }

    const { searchParams } = new URL(request.url)
    const { page, limit } = getPaginationParams(searchParams)
    const search = searchParams.get("search") || ""
    const department = searchParams.get("department") || undefined
    const role = searchParams.get("role") || undefined
    const employmentType = searchParams.get("employmentType") || undefined
    const isActive = searchParams.get("isActive")

    // Build where clause for staff members
    const staffWhere: any = {
      tenantId: session.user.tenantId,
    }

    if (department) {
      staffWhere.departmentId = department
    }

    if (employmentType) {
      staffWhere.employmentType = employmentType
    }

    // Build where clause for user
    const userWhere: any = {}

    if (search) {
      userWhere.OR = [
        { firstName: { contains: search, mode: "insensitive" } },
        { lastName: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
      ]
    }

    if (role) {
      userWhere.role = role
    }

    if (isActive !== null && isActive !== undefined) {
      userWhere.isActive = isActive === "true"
    }

    // Get total count
    const total = await prisma.staffMember.count({
      where: {
        ...staffWhere,
        ...(Object.keys(userWhere).length > 0 && {
          userId: {
            in: (
              await prisma.user.findMany({
                where: userWhere,
                select: { id: true },
              })
            ).map((u) => u.id),
          },
        }),
      },
    })

    // Get staff members with user data
    const staffMembers = await prisma.staffMember.findMany({
      where: {
        ...staffWhere,
        ...(Object.keys(userWhere).length > 0 && {
          userId: {
            in: (
              await prisma.user.findMany({
                where: userWhere,
                select: { id: true },
              })
            ).map((u) => u.id),
          },
        }),
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        certifications: {
          where: { status: "active" },
          orderBy: { expiryDate: "asc" },
        },
      },
    })

    // Fetch user data separately
    const userIds = staffMembers.map((s) => s.userId).filter((id): id is string => id !== null)

    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        phone: true,
        avatar: true,
        isActive: true,
      },
    })

    // Combine staff and user data
    const staffWithUsers = staffMembers.map((staff) => {
      const user = users.find((u) => u.id === staff.userId)
      return {
        ...staff,
        user,
      }
    })

    return successResponse(staffWithUsers, getPaginationMeta(total, page, limit))
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * POST /api/staff
 * Create a new staff member (creates both User and StaffMember)
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED")
    }

    // Only admins can create staff
    if (session.user.role !== "admin") {
      return errorResponse("Forbidden: Only admins can create staff members", 403, "FORBIDDEN")
    }

    const body = await request.json()
    const validatedData = createStaffSchema.parse(body)

    // Check platform-wide email uniqueness using unified validation
    try {
      await UserCreationService.validateEmailUniqueness(validatedData.email)
    } catch (error: any) {
      return errorResponse(error.message, 400, "EMAIL_EXISTS")
    }

    // Generate employee ID
    const lastStaff = await prisma.staffMember.findFirst({
      where: { tenantId: session.user.tenantId },
      orderBy: { createdAt: "desc" },
    })

    const empNumber = lastStaff ? parseInt(lastStaff.employeeId.replace("EMP", "")) + 1 : 1
    const employeeId = `EMP${empNumber.toString().padStart(6, "0")}`

    // 1. Create User & Identity via Service (Strict Transaction Part 1)
    let userId: string | null = null

    try {
      const result = await UserCreationService.createUser({
        email: validatedData.email,
        // eslint-disable-next-line no-restricted-syntax
        password: validatedData.password, // Passed to UserCreationService which handles AuthIdentity creation
        firstName: validatedData.firstName,
        lastName: validatedData.lastName,
        role: validatedData.role,
        tenantId: session.user.tenantId,
        portal: "tenant", // This is a Tenant Portal user
        phone: validatedData.phone,
        // staffType etc are not passed here because they belong so StaffMember table, not User table
      })
      userId = result.userId
    } catch (e: any) {
      return errorResponse(e.message || "Failed to create user account", 500)
    }

    // Resolve Department ID
    let departmentId = validatedData.department

    // Try to find existing department by ID or Name
    const existingDept = await prisma.department.findFirst({
      where: {
        tenantId: session.user.tenantId,
        OR: [{ id: departmentId }, { name: { equals: departmentId, mode: "insensitive" } }],
      },
    })

    if (existingDept) {
      departmentId = existingDept.id
    } else {
      // Create new department if it doesn't exist
      const newDept = await prisma.department.create({
        data: {
          tenantId: session.user.tenantId,
          name: validatedData.department, // Use the name from input
          head: "TBD",
          phone: "N/A",
          email: "department@example.com",
          location: "Main Campus",
        },
      })
      departmentId = newDept.id
    }

    // 2. Create Staff Member (Strict Transaction Part 2)
    // If this fails, we MUST rollback the User & Identity created in Part 1.
    try {
      const staffMember = await prisma.staffMember.create({
        data: {
          tenantId: session.user.tenantId,
          userId: userId, // Link to the user we just created
          employeeId,
          departmentId: departmentId, // Use the resolved departmentId
          position: validatedData.position,
          specialization: validatedData.specialization,
          licenseNumber: validatedData.licenseNumber,
          licenseExpiry: validatedData.licenseExpiry ? new Date(validatedData.licenseExpiry) : null,
          qualifications: validatedData.qualifications.join(", "),
          experience: validatedData.experience.toString(),
          joinDate: new Date(validatedData.joinDate),
          employmentType: validatedData.employmentType,
          salary: validatedData.salary,
          emergencyContactName: validatedData.emergencyContactName,
          emergencyContactRelationship: validatedData.emergencyContactRelationship,
          emergencyContactPhone: validatedData.emergencyContactPhone,
          address: validatedData.address,
          dateOfBirth: new Date(validatedData.dateOfBirth),
          bloodType: validatedData.bloodType,
          skills: validatedData.skills,
          languages: validatedData.languages,
          // Redundant fields required by schema (synced)
          firstName: validatedData.firstName,
          lastName: validatedData.lastName,
          email: validatedData.email,
          phone: validatedData.phone,
          role: validatedData.role,
          status: "active",
        },
      })

      // Return success
      return successResponse(
        {
          ...staffMember,
          user: {
            id: userId,
            email: validatedData.email,
            firstName: validatedData.firstName,
            lastName: validatedData.lastName,
            role: validatedData.role,
          },
        },
        undefined
      )
    } catch (error) {
      // ROLLBACK
      if (userId) {
        await UserCreationService.deleteUserAndIdentity(validatedData.email, userId, "tenant", session.user.tenantId)
      }

      return handleApiError(error)
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return errorResponse(
        `Validation failed: ${error.issues.map((e) => `${e.path.join(".")}: ${e.message}`).join(", ")}`,
        400,
        "VALIDATION_ERROR"
      )
    }
    return handleApiError(error)
  }
}
