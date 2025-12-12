import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { withSuperAdmin } from "@/lib/super-admin-auth"

// POST /api/super-admin/tenants/[id]/specialties - Assign specialty to tenant
async function assignSpecialty(
  request: Request,
  context: any
) {
  try {
    const params = await context.params
    const tenantId = params.id
    const body = await request.json()
    const { specialtyId } = body

    if (!specialtyId) {
      return NextResponse.json(
        { error: "Specialty ID is required" },
        { status: 400 }
      )
    }

    // Check if tenant exists
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    })

    if (!tenant) {
      return NextResponse.json(
        { error: "Tenant not found" },
        { status: 404 }
      )
    }

    // Check if specialty exists
    const specialty = await prisma.specialty.findUnique({
      where: { id: specialtyId },
    })

    if (!specialty) {
      return NextResponse.json(
        { error: "Specialty not found" },
        { status: 404 }
      )
    }

    // Check if already assigned
    const existing = await prisma.tenantSpecialty.findUnique({
      where: {
        tenantId_specialtyId: {
          tenantId,
          specialtyId,
        },
      },
    })

    if (existing) {
      return NextResponse.json(
        { error: "Specialty already assigned to this tenant" },
        { status: 400 }
      )
    }

    // Create assignment
    const assignment = await prisma.tenantSpecialty.create({
      data: {
        tenantId,
        specialtyId,
      },
      include: {
        specialty: true,
      },
    })

    return NextResponse.json(assignment, { status: 201 })
  } catch (error) {
    console.error("Error assigning specialty:", error)
    return NextResponse.json(
      { error: "Failed to assign specialty" },
      { status: 500 }
    )
  }
}

export const POST = withSuperAdmin(assignSpecialty)
