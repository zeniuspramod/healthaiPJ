import { NextRequest } from "next/server"
import { getDbClient } from "@/lib/db-client"
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils"
import { auth } from "@/auth"

/**
 * GET /api/departments
 * List all departments for the current tenant
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED")
    }

    // Get tenant-aware database client
    const db = await getDbClient()

    const departments = await db.department.findMany({
      where: {
        tenantId: session.user.tenantId,
      },
      select: {
        id: true,
        name: true,
        head: true,
        location: true,
      },
      orderBy: {
        name: "asc",
      },
    })

    return successResponse(departments)
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * POST /api/departments
 * Create a new department
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED")
    }

    // Only admins can create departments
    if (session.user.role !== "admin") {
      return errorResponse("Forbidden: Only admins can create departments", 403, "FORBIDDEN")
    }

    // Get tenant-aware database client
    const db = await getDbClient()

    const body = await request.json()
    const { name, head, phone, email, location } = body

    if (!name) {
      return errorResponse("Department name is required", 400, "VALIDATION_ERROR")
    }

    // Check if department already exists
    const existingDept = await db.department.findFirst({
      where: {
        tenantId: session.user.tenantId,
        name: { equals: name, mode: "insensitive" },
      },
    })

    if (existingDept) {
      return errorResponse("Department with this name already exists", 400, "DEPARTMENT_EXISTS")
    }

    const department = await db.department.create({
      data: {
        tenantId: session.user.tenantId,
        name,
        head: head || "TBD",
        phone: phone || "N/A",
        email: email || "department@example.com",
        location: location || "Main Campus",
      },
    })

    return successResponse(department)
  } catch (error) {
    return handleApiError(error)
  }
}
