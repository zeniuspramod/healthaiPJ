import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { withSuperAdmin } from "@/lib/super-admin-auth"

// DELETE /api/super-admin/tenants/[id]/specialties/[specialtyId] - Unassign specialty from tenant
async function unassignSpecialty(
  request: Request,
  context: any
) {
  try {
    const params = await context.params
    const { id: tenantId, specialtyId } = params

    // Check if assignment exists
    const assignment = await prisma.tenantSpecialty.findUnique({
      where: {
        tenantId_specialtyId: {
          tenantId,
          specialtyId,
        },
      },
    })

    if (!assignment) {
      return NextResponse.json(
        { error: "Specialty assignment not found" },
        { status: 404 }
      )
    }

    // Delete assignment
    await prisma.tenantSpecialty.delete({
      where: {
        tenantId_specialtyId: {
          tenantId,
          specialtyId,
        },
      },
    })

    return NextResponse.json(
      { message: "Specialty unassigned successfully" },
      { status: 200 }
    )
  } catch (error) {
    console.error("Error unassigning specialty:", error)
    return NextResponse.json(
      { error: "Failed to unassign specialty" },
      { status: 500 }
    )
  }
}

export const DELETE = withSuperAdmin(unassignSpecialty)
