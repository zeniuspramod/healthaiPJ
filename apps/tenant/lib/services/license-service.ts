import prisma from '@/lib/db'

export interface AssignLicenseData {
    tenantId: string
    licenseTypeKey: string
    quantity?: number
}

export interface BulkAssignResult {
    successful: string[] // tenant IDs
    failed: Array<{ tenantId: string; error: string }>
}

export class LicenseService {
    /**
     * Assign a license to a tenant
     */
    static async assignLicense(data: AssignLicenseData) {
        // Get license type
        const licenseType = await prisma.licenseType.findUnique({
            where: { key: data.licenseTypeKey },
        })

        if (!licenseType || !licenseType.isActive) {
            throw new Error('License type not found or inactive')
        }

        // Get active subscription
        const subscription = await prisma.subscription.findFirst({
            where: {
                tenantId: data.tenantId,
                status: 'active',
                endDate: { gte: new Date() },
            },
        })

        if (!subscription) {
            throw new Error('No active subscription found for tenant')
        }

        // Check if license already assigned
        const existingLicense = await prisma.subscriptionLicense.findUnique({
            where: {
                subscriptionId_licenseTypeId: {
                    subscriptionId: subscription.id,
                    licenseTypeId: licenseType.id,
                },
            },
        })

        if (existingLicense) {
            // If license already exists, update quantity if applicable
            if (licenseType.hasQuantity && data.quantity) {
                const updatedLicense = await prisma.subscriptionLicense.update({
                    where: {
                        subscriptionId_licenseTypeId: {
                            subscriptionId: subscription.id,
                            licenseTypeId: licenseType.id,
                        },
                    },
                    data: {
                        quantity: data.quantity,
                    },
                    include: {
                        licenseType: true,
                    },
                })
                return updatedLicense
            }
            // For non-quantity licenses, just return the existing one
            return existingLicense
        }

        // Validate quantity for quantity-based licenses
        if (licenseType.hasQuantity && !data.quantity) {
            throw new Error('Quantity required for this license type')
        }

        if (!licenseType.hasQuantity && data.quantity) {
            throw new Error('This license type does not support quantity')
        }

        // Create subscription license
        const subscriptionLicense = await prisma.subscriptionLicense.create({
            data: {
                subscriptionId: subscription.id,
                licenseTypeId: licenseType.id,
                quantity: data.quantity,
            },
            include: {
                licenseType: true,
            },
        })

        return subscriptionLicense
    }

    /**
     * Revoke a license from a tenant
     */
    static async revokeLicense(tenantId: string, licenseTypeKey: string) {
        // Get license type
        const licenseType = await prisma.licenseType.findUnique({
            where: { key: licenseTypeKey },
        })

        if (!licenseType) {
            throw new Error('License type not found')
        }

        // Get active subscription
        const subscription = await prisma.subscription.findFirst({
            where: {
                tenantId,
                status: 'active',
            },
        })

        if (!subscription) {
            throw new Error('No active subscription found for tenant')
        }

        // Delete subscription license
        const deleted = await prisma.subscriptionLicense.deleteMany({
            where: {
                subscriptionId: subscription.id,
                licenseTypeId: licenseType.id,
            },
        })

        if (deleted.count === 0) {
            throw new Error('License not found for this tenant')
        }

        return { success: true, message: 'License revoked successfully' }
    }

    /**
     * Validate if a tenant has access to a specific module
     */
    static async validateLicenseAccess(tenantId: string, moduleKey: string): Promise<boolean> {
        // Get active subscription with licenses
        const subscription = await prisma.subscription.findFirst({
            where: {
                tenantId,
                status: 'active',
                endDate: { gte: new Date() },
            },
            include: {
                licenses: {
                    include: {
                        licenseType: true,
                    },
                },
            },
        })

        if (!subscription) {
            return false
        }

        // Check if license exists for the module
        const hasLicense = subscription.licenses.some((license) => license.licenseType.key === moduleKey)

        return hasLicense
    }

    /**
     * Track license usage
     */
    static async trackLicenseUsage(tenantId: string, licenseTypeKey: string, quantity: number = 1, metadata?: any) {
        // Get license type
        const licenseType = await prisma.licenseType.findUnique({
            where: { key: licenseTypeKey },
        })

        if (!licenseType) {
            throw new Error('License type not found')
        }

        // Create usage log
        const usageLog = await prisma.licenseUsageLog.create({
            data: {
                tenantId,
                licenseTypeId: licenseType.id,
                usedQuantity: quantity,
                metadata,
            },
        })

        return usageLog
    }

    /**
     * Get license usage statistics for a tenant
     */
    static async getLicenseUsage(tenantId: string, startDate?: Date, endDate?: Date) {
        const where: any = { tenantId }

        if (startDate || endDate) {
            where.timestamp = {}
            if (startDate) where.timestamp.gte = startDate
            if (endDate) where.timestamp.lte = endDate
        }

        const usageLogs = await prisma.licenseUsageLog.findMany({
            where,
            include: {
                licenseType: true,
            },
            orderBy: {
                timestamp: 'desc',
            },
        })

        // Aggregate usage by license type
        const aggregated = usageLogs.reduce(
            (acc, log) => {
                const key = log.licenseType.key
                if (!acc[key]) {
                    acc[key] = {
                        licenseType: log.licenseType,
                        totalUsage: 0,
                        count: 0,
                    }
                }
                acc[key].totalUsage += log.usedQuantity
                acc[key].count += 1
                return acc
            },
            {} as Record<string, any>
        )

        return {
            logs: usageLogs,
            aggregated: Object.values(aggregated),
        }
    }

    /**
     * Bulk assign licenses to multiple tenants
     */
    static async bulkAssignLicenses(tenantIds: string[], licenseTypeKey: string, quantity?: number): Promise<BulkAssignResult> {
        const result: BulkAssignResult = {
            successful: [],
            failed: [],
        }

        for (const tenantId of tenantIds) {
            try {
                await this.assignLicense({
                    tenantId,
                    licenseTypeKey,
                    quantity,
                })
                result.successful.push(tenantId)
            } catch (error) {
                result.failed.push({
                    tenantId,
                    error: error instanceof Error ? error.message : 'Unknown error',
                })
            }
        }

        return result
    }

    /**
     * Get license catalog (all available license types)
     */
    static async getLicenseCatalog() {
        const licenseTypes = await prisma.licenseType.findMany({
            where: {
                isActive: true,
            },
            include: {
                _count: {
                    select: {
                        subscriptionLicenses: true,
                    },
                },
            },
            orderBy: {
                category: 'asc',
            },
        })

        // Group by category
        const grouped = licenseTypes.reduce(
            (acc, license) => {
                if (!acc[license.category]) {
                    acc[license.category] = []
                }
                acc[license.category].push({
                    ...license,
                    assignmentCount: license._count.subscriptionLicenses,
                })
                return acc
            },
            {} as Record<string, any[]>
        )

        return {
            all: licenseTypes,
            byCategory: grouped,
        }
    }

    /**
     * Get tenant's active licenses
     */
    static async getTenantLicenses(tenantId: string) {
        const subscription = await prisma.subscription.findFirst({
            where: {
                tenantId,
                status: 'active',
                endDate: { gte: new Date() },
            },
            include: {
                licenses: {
                    include: {
                        licenseType: true,
                    },
                },
            },
        })

        if (!subscription) {
            return []
        }

        return subscription.licenses.map((license) => ({
            key: license.licenseType.key,
            name: license.licenseType.name,
            description: license.licenseType.description,
            category: license.licenseType.category,
            hasQuantity: license.licenseType.hasQuantity,
            quantity: license.quantity,
        }))
    }
}
