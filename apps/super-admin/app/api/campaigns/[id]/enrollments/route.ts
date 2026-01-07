
import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { managementDb } from '@healthai/database'

// Force recompile
export async function GET(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getCurrentUser()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await context.params
        const { searchParams } = new URL(req.url)
        const page = parseInt(searchParams.get('page') || '1')
        const pageSize = parseInt(searchParams.get('pageSize') || '20')
        const skip = (page - 1) * pageSize

        const [enrollmentsRAW, total] = await Promise.all([
            managementDb.platformCampaignEnrollment.findMany({
                where: { campaignId: id },
                orderBy: { createdAt: 'desc' },
                take: pageSize,
                skip,
            }),
            managementDb.platformCampaignEnrollment.count({
                where: { campaignId: id }
            })
        ])

        // Collect IDs
        const tenantIds = enrollmentsRAW
            .filter(e => e.tenantId)
            .map(e => e.tenantId as string)

        const leadIds = enrollmentsRAW
            .filter(e => e.leadId)
            .map(e => e.leadId as string)

        // Fetch Names
        const [tenants, leads] = await Promise.all([
            tenantIds.length > 0
                ? managementDb.tenant.findMany({
                    where: { id: { in: tenantIds } },
                    select: { id: true, name: true }
                })
                : [],
            leadIds.length > 0
                ? managementDb.platformLead.findMany({
                    where: { id: { in: leadIds } },
                    select: { id: true, contactName: true, organizationName: true }
                })
                : []
        ])

        const tenantMap = new Map(tenants.map(t => [t.id, t.name]))
        const leadMap = new Map(leads.map(l => [l.id, l.organizationName || l.contactName]))

        // Map to response
        const enrollments = enrollmentsRAW.map(e => {
            let entityName = 'Unknown'
            let entityType = 'Unknown'

            if (e.tenantId) {
                entityType = 'Tenant'
                entityName = tenantMap.get(e.tenantId) || e.tenantId
            } else if (e.leadId) {
                entityType = 'Lead'
                entityName = leadMap.get(e.leadId) || e.leadId
            }

            return {
                ...e,
                entityName,
                entityType
            }
        })

        return NextResponse.json({
            enrollments,
            total,
            page,
            pageSize,
            totalPages: Math.ceil(total / pageSize)
        })
    } catch (error) {
        console.error('[API] Error fetching enrollments:', error)
        return NextResponse.json(
            { error: 'Failed to fetch enrollments' },
            { status: 500 }
        )
    }
}
