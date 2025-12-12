import { prisma } from '@/lib/db'

export interface CreateLicenseTypeData {
  key: string
  name: string
  description?: string
  category: 'module' | 'feature' | 'capacity'
  hasQuantity: boolean
}

export class LicenseManagementService {
  /**
   * Create a new license type
   */
  static async createLicenseType(data: CreateLicenseTypeData, adminId: string) {
    // Check if license key already exists
    const existing = await prisma.licenseType.findUnique({
      where: { key: data.key },
    })

    if (existing) {
      throw new Error('A license type with this key already exists')
    }

    const licenseType = await prisma.licenseType.create({
      data,
    })

    // Log the action
    await prisma.auditLog.create({
      data: {
        adminId,
        adminType: 'super_admin',
        action: 'create_license_type',
        entityType: 'license',
        entityId: licenseType.id,
        afterState: licenseType,
        severity: 'info',
      },
    })

    return licenseType
  }

  /**
   * Assign license to subscription
   */
  static async assignLicense(
    subscriptionId: string,
    licenseTypeId: string,
    quantity: number | null,
    adminId: string
  ) {
    // Check if subscription exists
    const subscription = await prisma.subscription.findUnique({
      where: { id: subscriptionId },
      include: { tenant: true },
    })

    if (!subscription) {
      throw new Error('Subscription not found')
    }

    // Check if license type exists
    const licenseType = await prisma.licenseType.findUnique({
      where: { id: licenseTypeId },
    })

    if (!licenseType) {
      throw new Error('License type not found')
    }

    // Check if already assigned
    const existing = await prisma.subscriptionLicense.findUnique({
      where: {
        subscriptionId_licenseTypeId: {
          subscriptionId,
          licenseTypeId,
        },
      },
    })

    if (existing) {
      throw new Error('License already assigned to this subscription')
    }

    const subscriptionLicense = await prisma.subscriptionLicense.create({
      data: {
        subscriptionId,
        licenseTypeId,
        quantity,
        isActive: true,
      },
    })

    // Log the action
    await prisma.auditLog.create({
      data: {
        adminId,
        adminType: 'super_admin',
        action: 'assign_license',
        entityType: 'license',
        entityId: subscriptionLicense.id,
        afterState: {
          subscriptionId,
          licenseTypeId,
          tenantId: subscription.tenantId,
          quantity,
        },
        severity: 'info',
      },
    })

    return subscriptionLicense
  }

  /**
   * Revoke license from subscription
   */
  static async revokeLicense(subscriptionId: string, licenseTypeId: string, adminId: string) {
    const subscriptionLicense = await prisma.subscriptionLicense.findUnique({
      where: {
        subscriptionId_licenseTypeId: {
          subscriptionId,
          licenseTypeId,
        },
      },
      include: {
        subscription: true,
      },
    })

    if (!subscriptionLicense) {
      throw new Error('License assignment not found')
    }

    // Log the action before deletion
    await prisma.auditLog.create({
      data: {
        adminId,
        adminType: 'super_admin',
        action: 'revoke_license',
        entityType: 'license',
        entityId: subscriptionLicense.id,
        beforeState: subscriptionLicense,
        severity: 'warning',
      },
    })

    await prisma.subscriptionLicense.delete({
      where: {
        subscriptionId_licenseTypeId: {
          subscriptionId,
          licenseTypeId,
        },
      },
    })

    return { success: true }
  }

  /**
   * Get licenses for a tenant
   */
  static async getLicensesForTenant(tenantId: string) {
    const subscriptions = await prisma.subscription.findMany({
      where: {
        tenantId,
        status: 'active',
      },
      include: {
        licenses: {
          where: { isActive: true },
          include: {
            licenseType: true,
          },
        },
      },
    })

    const licenses = subscriptions.flatMap((sub) =>
      sub.licenses.map((lic) => ({
        ...lic.licenseType,
        quantity: lic.quantity,
        activatedAt: lic.activatedAt,
        expiresAt: lic.expiresAt,
      }))
    )

    return licenses
  }

  /**
   * Validate license usage
   */
  static async validateLicenseUsage(tenantId: string, licenseKey: string): Promise<boolean> {
    const licenses = await this.getLicensesForTenant(tenantId)
    return licenses.some((lic) => lic.key === licenseKey)
  }

  /**
   * List all license types
   */
  static async listLicenseTypes() {
    return prisma.licenseType.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    })
  }

  /**
   * Get license usage statistics
   */
  static async getLicenseUsageStats() {
    const licenseTypes = await prisma.licenseType.findMany({
      include: {
        subscriptionLicenses: {
          where: { isActive: true },
          include: {
            subscription: {
              include: {
                tenant: true,
              },
            },
          },
        },
      },
    })

    return licenseTypes.map((licenseType) => ({
      id: licenseType.id,
      key: licenseType.key,
      name: licenseType.name,
      category: licenseType.category,
      totalAssignments: licenseType.subscriptionLicenses.length,
      activeTenants: new Set(
        licenseType.subscriptionLicenses.map((sl) => sl.subscription.tenantId)
      ).size,
    }))
  }
}
