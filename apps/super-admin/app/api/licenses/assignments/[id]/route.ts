import { NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { prisma } from '@/lib/db'
import { AuditService } from '@/lib/services/audit-service'

/**
 * DELETE /api/super-admin/licenses/assignments/[id]
 * Unassign a license from a tenant (removes SubscriptionLicense)
 */
export const DELETE = withSuperAdmin(async (request: Request, context: any) => {
  try {
    const params = await context.params
    const subscriptionLicenseId = params.id

    // Find the subscription license
    const subscriptionLicense = await prisma.subscriptionLicense.findUnique({
      where: { id: subscriptionLicenseId },
      include: {
        licenseType: true,
        subscription: {
          include: {
            tenant: true,
          },
        },
      },
    })

    if (!subscriptionLicense) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'License assignment not found' } },
        { status: 404 }
      )
    }

    // Store data for audit log before deletion
    const auditData = {
      tenantId: subscriptionLicense.subscription.tenantId,
      tenantName: subscriptionLicense.subscription.tenant.name,
      licenseTypeId: subscriptionLicense.licenseTypeId,
      licenseTypeName: subscriptionLicense.licenseType.name,
      quantity: subscriptionLicense.quantity,
    }

    // Delete the subscription license
    await prisma.subscriptionLicense.delete({
      where: { id: subscriptionLicenseId },
    })

    // Log the action
    await AuditService.createLog({
      adminId: context.session.user.id,
      adminType: 'super_admin',
      action: 'unassign_license',
      entityType: 'subscription_license',
      entityId: subscriptionLicenseId,
      beforeState: auditData,
      ipAddress: request.headers.get('x-forwarded-for') || undefined,
      userAgent: request.headers.get('user-agent') || undefined,
      severity: 'info',
    })

    return NextResponse.json({
      success: true,
      message: 'License unassigned successfully',
    })
  } catch (error) {
    console.error('Error unassigning license:', error)
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to unassign license',
        },
      },
      { status: 500 }
    )
  }
})
