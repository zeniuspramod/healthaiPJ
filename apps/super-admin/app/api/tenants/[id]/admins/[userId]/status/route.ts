import { NextRequest, NextResponse } from "next/server"
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { AdministratorProvisioningServiceFixed } from "@/lib/services/administrator-provisioning-service-fixed"
import { AuditService } from '@/lib/services/audit-service'

/**
 * PATCH /api/tenants/[id]/admins/[userId]/status
 * Update administrator status (active/inactive)
 * Requirements: 9.2, 9.4
 */
export const PATCH = withSuperAdmin(async (request: NextRequest, context: any) => {
  try {
    const params = await context.params
    const tenantId = params.id
    const userId = params.userId
    const { status } = await request.json()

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

    if (!status || !["active", "inactive"].includes(status)) {
      return NextResponse.json(
        {
          error: {
            code: "INVALID_STATUS",
            message: "Status must be either 'active' or 'inactive'",
          },
        },
        { status: 400 }
      )
    }

    // Update status in correct database based on deployment model
    if (status === "inactive") {
      await AdministratorProvisioningServiceFixed.deactivateAdministrator(tenantId, userId)
    } else {
      await AdministratorProvisioningServiceFixed.reactivateAdministrator(tenantId, userId)
    }

    // Log the action
    await AuditService.logSuperAdminAction(
      context.session.user.id,
      'update_administrator_status',
      'administrator',
      userId,
      {
        afterState: { tenantId, status },
        ipAddress: request.headers.get('x-forwarded-for') || undefined,
        userAgent: request.headers.get('user-agent') || undefined,
        severity: 'info'
      }
    )

    return NextResponse.json({
      success: true,
      message: `Administrator ${status === "active" ? "reactivated" : "deactivated"} successfully`,
      status
    })
  } catch (error) {
    console.error("Error updating administrator status:", error)
    const message = error instanceof Error ? error.message : "Failed to update administrator status"
    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message,
        },
      },
      { status: 500 }
    )
  }
})