import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/db"
import { successResponse, errorResponse, handleApiError, getPaginationParams, getPaginationMeta } from "@/lib/api-utils"
import { createDepartmentSchema, departmentQuerySchema } from "@/lib/validations/department"
import { auth } from "@/auth"
import { z } from "zod"

/**
 * GET /api/departments
 * List all departments with pagination and filtering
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

    // Build where clause
    const where: any = {
      tenantId: session.user.tenantId,
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ]
    }

    // Get total count
    const total = await prisma.department.count({ where })

    // Get departments
    const departments = await prisma.department.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { name: "asc" },
    })

    return successResponse(departments, getPaginationMeta(total, page, limit))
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

    const body = await request.json()
    const validatedData = createDepartmentSchema.parse(body)

    const department = await prisma.department.create({
      data: {
        tenantId: session.user.tenantId,
        name: validatedData.name,
        description: validatedData.description,
        headOfDepartment: validatedData.headOfDepartment,
        budget: validatedData.budget,
        location: validatedData.location,
        phone: validatedData.phone,
        email: validatedData.email,
      },
    })

    return successResponse(department)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return errorResponse(
        `Validation failed: ${error.errors.map((e) => `${e.path.join(".")}: ${e.message}`).join(", ")}`,
        400,
        "VALIDATION_ERROR"
      )
    }
    return handleApiError(error)
  }
}
