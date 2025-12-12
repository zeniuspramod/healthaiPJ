import { NextRequest, NextResponse } from "next/server"
import { withSuperAdmin } from "@/lib/super-admin-auth"
import { AdministratorProvisioningServiceFixed } from "@/lib/services/administrator-provisioning-service-fixed"

/**
 * GET /api/tenants/[id]/admins/[userId]
 * Get detailed administrator information
 */
export const GET = withSuperAdmin(async (
  request: NextRequest,
  context: any
) => {
  try {
    const params = await context.params
    const { id: tenantId, userId } = params

    if (!tenantId || !userId) {
      return NextResponse.json(
        {
          error: {
            code: "MISSING_PARAMETERS",
            message: "Tenant ID and User ID are required",
          },
        },
        { status: 400 }
      )
    }

    const adminDetails = await AdministratorProvisioningServiceFixed.getAdministratorDetails(tenantId, userId)

    if (!adminDetails) {
      return NextResponse.json(
        {
          error: {
            code: "ADMIN_NOT_FOUND",
            message: "Administrator not found",
          },
        },
        { status: 404 }
      )
    }

    return NextResponse.json(adminDetails)
  } catch (error) {
    console.error("Error fetching administrator details:", error)
    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: error instanceof Error ? error.message : "Failed to fetch administrator details",
        },
      },
      { status: 500 }
    )
  }
})

/**
 * DELETE /api/tenants/[id]/admins/[userId]
 * Delete administrator account
 */
export const DELETE = withSuperAdmin(async (
  request: NextRequest,
  context: any
) => {
  try {
    const params = await context.params
    const { id: tenantId, userId } = params

    if (!tenantId || !userId) {
      return NextResponse.json(
        {
          error: {
            code: "MISSING_PARAMETERS",
            message: "Tenant ID and User ID are required",
          },
        },
        { status: 400 }
      )
    }

    // Verify admin exists before deletion
    const adminDetails = await AdministratorProvisioningServiceFixed.getAdministratorDetails(tenantId, userId)

    if (!adminDetails) {
      return NextResponse.json(
        {
          error: {
            code: "ADMIN_NOT_FOUND",
            message: "Administrator not found",
          },
        },
        { status: 404 }
      )
    }

    // Delete the administrator
    await AdministratorProvisioningServiceFixed.deleteAdministrator(tenantId, userId)

    return NextResponse.json({
      success: true,
      message: `Administrator ${adminDetails.name} has been deleted successfully`,
      deletedAdmin: {
        id: adminDetails.id,
        name: adminDetails.name,
        email: adminDetails.email
      }
    })
  } catch (error) {
    console.error("Error deleting administrator:", error)
    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: error instanceof Error ? error.message : "Failed to delete administrator",
        },
      },
      { status: 500 }
    )
  }
})