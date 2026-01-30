import { NextRequest } from "next/server"
import { getDbClient } from "@/lib/db-client"
import { successResponse, errorResponse, handleApiError, getPaginationParams, getPaginationMeta } from "@/lib/api-utils"
import { createStaffSchema } from "@/lib/validations/staff"
import { auth } from "@/auth"
import { UserCreationService, AuthIdentityService, TenantService } from "@healthai/services"
import { sendStaffInvitationEmail } from "@healthai/services"
import { z } from "zod"
import crypto from "crypto"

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

    // Get tenant-aware database client
    const db = await getDbClient()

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
    const total = await db.staffMember.count({
      where: {
        ...staffWhere,
        ...(Object.keys(userWhere).length > 0 && {
          userId: {
            in: (
              await db.user.findMany({
                where: userWhere,
                select: { id: true },
              })
            ).map((u) => u.id),
          },
        }),
      },
    })

    // Get staff members with user data
    const staffMembers = await db.staffMember.findMany({
      where: {
        ...staffWhere,
        ...(Object.keys(userWhere).length > 0 && {
          userId: {
            in: (
              await db.user.findMany({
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

    const users = await db.user.findMany({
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
    }).filter((staff) => staff.user !== undefined) // Filter out staff without user data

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
  console.log("🚀 POST /api/staff - ENTRY POINT")

  try {
    console.log("🚀 POST /api/staff - INSIDE TRY BLOCK")
    console.log("=== Staff Creation API Called ===")

    console.log("🔐 Getting session...")
    const session = await auth()
    console.log("🔐 Session result:", session ? "Found" : "Not found")
    if (!session?.user) {
      console.log("❌ Unauthorized - no session")
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED")
    }

    // Only admins can create staff
    if (session.user.role !== "admin") {
      console.log("❌ Forbidden - user role:", session.user.role)
      return errorResponse("Forbidden: Only admins can create staff members", 403, "FORBIDDEN")
    }

    // Get tenant-aware database client (handles both shared and isolated tenants)
    const db = await getDbClient()
    console.log("✅ Got tenant-aware database client for tenant:", session.user.tenantId)

    const body = await request.json()
    console.log("📝 Request body received:", JSON.stringify(body, null, 2))

    const validatedData = createStaffSchema.parse(body)
    console.log("✅ Data validation passed")

    // Check platform-wide email uniqueness using unified validation
    try {
      await UserCreationService.validateEmailUniqueness(validatedData.email)
      console.log("✅ Email uniqueness validated")
    } catch (error: any) {
      console.log("❌ Email validation failed:", error.message)
      return errorResponse(error.message, 400, "EMAIL_EXISTS")
    }

    // Generate employee ID
    const lastStaff = await db.staffMember.findFirst({
      where: { tenantId: session.user.tenantId },
      orderBy: { createdAt: "desc" },
    })

    const empNumber = lastStaff ? parseInt(lastStaff.employeeId.replace("EMP", "")) + 1 : 1
    const employeeId = `EMP${empNumber.toString().padStart(6, "0")}`

    // Generate activation token and placeholder password
    const activationToken = AuthIdentityService.generateActivationToken()
    const placeholderPassword = crypto.randomBytes(32).toString('hex')
    const tokenExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours

    // 1. Create User & Identity via Service (Strict Transaction Part 1)
    let userId: string | null = null

    try {
      console.log("Creating user with data:", {
        email: validatedData.email,
        firstName: validatedData.firstName,
        lastName: validatedData.lastName,
        role: validatedData.role,
        tenantId: session.user.tenantId,
        portal: "tenant",
        phone: validatedData.phone,
      })

      const result = await UserCreationService.createUser({
        email: validatedData.email,
        password: placeholderPassword, // Placeholder password - user won't know this
        firstName: validatedData.firstName,
        lastName: validatedData.lastName,
        role: validatedData.role,
        tenantId: session.user.tenantId,
        portal: "tenant", // This is a Tenant Portal user
        phone: validatedData.phone,
      })
      userId = result.userId
      console.log("✅ User created successfully with ID:", userId)
    } catch (e: any) {
      console.log("❌ User creation failed:", e.message)
      return errorResponse(e.message || "Failed to create user account", 500)
    }

    // Use department ID directly from form (no need to resolve)
    const departmentId = validatedData.department
    console.log("Using department ID:", departmentId)

    // Verify that the department exists and belongs to the current tenant
    const department = await db.department.findFirst({
      where: {
        id: departmentId,
        tenantId: session.user.tenantId,
      },
    })

    if (!department) {
      console.log("❌ Department not found or doesn't belong to tenant:", {
        departmentId,
        tenantId: session.user.tenantId
      })
      // Rollback user creation
      if (userId) {
        await UserCreationService.deleteUserAndIdentity(validatedData.email, userId, "tenant", session.user.tenantId)
      }
      return errorResponse("Invalid department selected", 400, "INVALID_DEPARTMENT")
    }

    console.log("✅ Department validated:", department.name)

    // 2. Create Staff Member (Strict Transaction Part 2)
    // If this fails, we MUST rollback the User & Identity created in Part 1.
    try {
      console.log("Creating staff member with data:", {
        tenantId: session.user.tenantId,
        userId: userId,
        departmentId: departmentId,
        employeeId: employeeId
      })

      console.log("Creating staff member with minimal data...")
      const staffMember = await db.staffMember.create({
        data: {
          tenantId: session.user.tenantId,
          departmentId: departmentId,
          userId: userId, // Link to the created user
          employeeId,
          firstName: validatedData.firstName,
          lastName: validatedData.lastName,
          role: validatedData.role,
          phone: validatedData.phone,
          email: validatedData.email,
          status: "active",
          position: validatedData.position || "Staff",
          specialization: validatedData.specialization,
          licenseNumber: validatedData.licenseNumber,
          licenseExpiry: validatedData.licenseExpiry ? new Date(validatedData.licenseExpiry) : null,
          qualifications: validatedData.qualifications?.join(", "),
          experience: validatedData.experience.toString(),
          joinDate: new Date(validatedData.joinDate),
          employmentType: validatedData.employmentType,
          emergencyContactName: validatedData.emergencyContactName,
          emergencyContactRelationship: validatedData.emergencyContactRelationship,
          emergencyContactPhone: validatedData.emergencyContactPhone,
          address: validatedData.address,
          dateOfBirth: new Date(validatedData.dateOfBirth),
          bloodType: validatedData.bloodType,
          skills: validatedData.skills,
          languages: validatedData.languages,
        },
      })
      console.log("✅ Staff member created successfully:", staffMember.id)

      // Store activation token
      await AuthIdentityService.storeVerificationToken(
        validatedData.email,
        activationToken,
        tokenExpiresAt,
        'ACTIVATION',
        session.user.tenantId
        // createdBy removed as it requires a SuperAdmin ID which doesn't exist for tenant admins
      )

      // Get tenant information for email
      const tenant = await TenantService.getTenantById(session.user.tenantId)

      // Send staff invitation email
      try {
        const authGatewayUrl = process.env.AUTH_GATEWAY_URL
        if (!authGatewayUrl) {
          console.error('AUTH_GATEWAY_URL not configured')
          throw new Error('Server configuration error')
        }
        const activationLink = `${authGatewayUrl}/activate?token=${activationToken}&email=${encodeURIComponent(validatedData.email)}&tenantId=${session.user.tenantId}&type=staff`

        await sendStaffInvitationEmail(
          session.user.tenantId,
          validatedData.email,
          {
            staffName: `${validatedData.firstName} ${validatedData.lastName}`,
            tenantName: tenant?.name || 'Your Organization',
            activationLink
          }
        )

        console.log(`Staff invitation email sent to ${validatedData.email}`)
      } catch (emailError) {
        // Log email error but don't fail the staff creation
        console.error('Failed to send staff invitation email:', emailError)
      }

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
          invitationSent: true,
          message: "Staff member created and invitation email sent"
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
    console.error("❌ Staff creation error:", error)
    if (error instanceof z.ZodError) {
      console.log("Validation error details:", JSON.stringify(error.issues, null, 2))
      return errorResponse(
        `Validation failed: ${error.issues.map((e) => `${e.path.join(".")}: ${e.message}`).join(", ")}`,
        400,
        "VALIDATION_ERROR"
      )
    }

    // Handle Prisma foreign key constraint errors
    if (error && typeof error === 'object' && 'code' in error) {
      if (error.code === 'P2003') {
        console.log("❌ Foreign key constraint error details:", JSON.stringify(error, null, 2))

        // Try to identify which constraint failed
        const meta = (error as any).meta
        if (meta && meta.field_name) {
          return errorResponse(
            `Foreign key constraint failed on field: ${meta.field_name}. Please check that the referenced data exists.`,
            400,
            "FOREIGN_KEY_CONSTRAINT"
          )
        }

        return errorResponse(
          "Foreign key constraint failed. Please check that all referenced data exists.",
          400,
          "FOREIGN_KEY_CONSTRAINT"
        )
      }
    }

    return handleApiError(error)
  }
}
