import { getDiagnosticTenantContext } from '@healthai/database'

type ReferringProviderCreateData = {
    type: 'doctor' | 'hospital' | 'clinic'
    name: string
    phone: string
    email?: string
    hospitalName?: string
    address?: string
    city?: string
    state?: string
    commissionType: 'percentage' | 'fixed'
    commissionValue: number
    bankName?: string
    accountNumber?: string
    ifscCode?: string
    panNumber?: string
}

export class ReferringProviderService {
    /**
     * Search providers by name (for autocomplete)
     */
    static async searchProviders(tenantId: string, query: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const providers = await db.referringProvider.findMany({
            where: {
                tenantId,
                isActive: true,
                name: {
                    contains: query,
                    mode: 'insensitive'
                }
            },
            select: {
                id: true,
                name: true,
                type: true,
                phone: true,
                hospitalName: true
            },
            take: 10,
            orderBy: { name: 'asc' }
        })

        return providers
    }

    /**
     * Create new referring provider
     */
    static async createProvider(tenantId: string, data: ReferringProviderCreateData) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const provider = await db.referringProvider.create({
            data: {
                tenantId,
                type: data.type,
                name: data.name,
                phone: data.phone,
                email: data.email,
                hospitalName: data.hospitalName,
                address: data.address,
                city: data.city,
                state: data.state,
                commissionType: data.commissionType,
                commissionValue: data.commissionValue,
                bankName: data.bankName,
                accountNumber: data.accountNumber,
                ifscCode: data.ifscCode,
                panNumber: data.panNumber,
                isActive: true
            }
        })

        return provider
    }

    /**
     * Update provider details
     */
    static async updateProvider(
        tenantId: string,
        providerId: string,
        data: Partial<ReferringProviderCreateData>
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const provider = await db.referringProvider.updateMany({
            where: { id: providerId, tenantId },
            data: {
                type: data.type,
                name: data.name,
                phone: data.phone,
                email: data.email,
                hospitalName: data.hospitalName,
                address: data.address,
                city: data.city,
                state: data.state,
                commissionType: data.commissionType,
                commissionValue: data.commissionValue,
                bankName: data.bankName,
                accountNumber: data.accountNumber,
                ifscCode: data.ifscCode,
                panNumber: data.panNumber
            }
        })

        if (provider.count === 0) throw new Error('Provider not found or access denied')

        return { id: providerId }
    }

    /**
     * Get provider with statistics
     */
    static async getProviderStats(tenantId: string, providerId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const provider = await db.referringProvider.findFirst({
            where: { id: providerId, tenantId },
            include: {
                orders: {
                    select: {
                        id: true,
                        orderNumber: true,
                        netAmount: true,
                        createdAt: true
                    }
                },
                imagingOrders: {
                    select: {
                        id: true,
                        orderNumber: true,
                        amount: true,
                        createdAt: true
                    }
                },
                commissions: {
                    select: {
                        id: true,
                        month: true,
                        orderAmount: true,
                        commissionAmount: true,
                        netPayable: true,
                        status: true
                    }
                }
            }
        })

        if (!provider) throw new Error('Provider not found')

        // Calculate stats
        const totalLabOrders = provider.orders.length
        const totalImagingOrders = provider.imagingOrders.length
        const totalReferrals = totalLabOrders + totalImagingOrders

        const totalLabRevenue = provider.orders.reduce((sum, order) => sum + order.netAmount, 0)
        const totalImagingRevenue = provider.imagingOrders.reduce((sum, order) => sum + order.amount, 0)
        const totalRevenue = totalLabRevenue + totalImagingRevenue

        const totalCommissionPaid = provider.commissions
            .filter(c => c.status === 'paid')
            .reduce((sum, c) => sum + c.netPayable, 0)

        const totalCommissionPending = provider.commissions
            .filter(c => c.status === 'pending')
            .reduce((sum, c) => sum + c.netPayable, 0)

        return {
            provider,
            stats: {
                totalReferrals,
                totalLabOrders,
                totalImagingOrders,
                totalRevenue,
                totalLabRevenue,
                totalImagingRevenue,
                totalCommissionPaid,
                totalCommissionPending
            }
        }
    }

    /**
     * List all providers
     */
    static async listProviders(tenantId: string, filters?: {
        type?: string
        isActive?: boolean
    }) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const providers = await db.referringProvider.findMany({
            where: {
                tenantId,
                type: filters?.type,
                isActive: filters?.isActive
            },
            include: {
                _count: {
                    select: {
                        orders: true,
                        imagingOrders: true
                    }
                }
            },
            orderBy: { name: 'asc' }
        })

        return providers.map(provider => ({
            ...provider,
            totalReferrals: provider._count.orders + provider._count.imagingOrders
        }))
    }

    /**
     * Deactivate provider
     */
    static async deactivateProvider(tenantId: string, providerId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const result = await db.referringProvider.updateMany({
            where: { id: providerId, tenantId },
            data: { isActive: false }
        })

        if (result.count === 0) throw new Error('Provider not found or access denied')

        return { id: providerId, isActive: false }
    }
}
