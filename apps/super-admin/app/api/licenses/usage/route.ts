import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { prisma } from '@/lib/db'

// GET /api/super-admin/licenses/usage - Get license usage statistics
export const GET = withSuperAdmin(async (request: Request) => {
    try {
        const { searchParams } = new URL(request.url)
        const tenantId = searchParams.get('tenantId')

        // If tenantId is provided, return licenses for that specific tenant
        if (tenantId) {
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

            return NextResponse.json({
                licenses: subscription?.licenses || [],
            })
        }

        // Otherwise, return overall license usage statistics
        const licenseTypes = await prisma.licenseType.findMany({
            where: { isActive: true },
            include: {
                subscriptionLicenses: {
                    include: {
                        subscription: true,
                    },
                },
            },
        })

        // Calculate usage statistics for each license type
        const usage = licenseTypes.map((licenseType) => {
            const activeLicenses = licenseType.subscriptionLicenses.filter(
                (sl: any) => sl.subscription && sl.subscription.status === 'active' && new Date(sl.subscription.endDate) >= new Date()
            )

            const tenantCount = activeLicenses.length
            const totalQuantity = licenseType.hasQuantity
                ? activeLicenses.reduce((sum: number, sl: any) => sum + (sl.quantity || 0), 0)
                : null
            
            // For quantity-based licenses, we'd need to track actual usage
            // For now, we'll use a simplified calculation
            const usedQuantity = totalQuantity

            return {
                licenseTypeKey: licenseType.key,
                licenseTypeName: licenseType.name,
                tenantCount,
                totalQuantity,
                usedQuantity,
            }
        })

        return NextResponse.json(usage)
    } catch (error) {
        console.error('Error fetching license usage:', error)
        return NextResponse.json(
            { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch license usage' } },
            { status: 500 }
        )
    }
})
