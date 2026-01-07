// Force rebuild
import { NextRequest, NextResponse } from 'next/server'
import { verifySuperAdminAccess } from '@/lib/super-admin-auth'
import { SeedService } from '@healthai/services'

export async function POST(
    req: NextRequest,
    context: any
) {
    const { error } = await verifySuperAdminAccess(req)

    if (error) {
        return error
    }

    // Need to await params in Next.js 15+
    const params = await context.params
    const { id: tenantId } = params

    if (!tenantId) {
        return NextResponse.json(
            { error: 'Tenant ID is required' },
            { status: 400 }
        )
    }

    try {
        await SeedService.seedAll(tenantId)
        return NextResponse.json({ success: true, message: 'Seeding initiated' })
    } catch (e: any) {
        console.error('Seeding failed:', e)
        return NextResponse.json(
            { error: e.message || 'Seeding failed' },
            { status: 500 }
        )
    }
}
