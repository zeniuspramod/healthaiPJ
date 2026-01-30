import { NextResponse } from 'next/server'
import { getDbClient } from "@/lib/db-client"

export async function GET(request: Request) {
    console.log('[Internal/Admins] API Request received')

    try {
        // 1. Verify Super Admin Key
        const superAdminKey = request.headers.get('x-super-admin-key')
        const validKey = process.env.SUPER_ADMIN_API_KEY || 'development-super-admin-key'

        if (superAdminKey !== validKey) {
            console.warn('[Internal/Admins] Unauthorized attempt')
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            )
        }

        // 2. Parse Query Params
        const { searchParams } = new URL(request.url)
        const tenantId = searchParams.get('tenantId')

        if (!tenantId) {
            console.warn('[Internal/Admins] Missing tenantId')
            return NextResponse.json(
                { error: 'Missing tenantId' },
                { status: 400 }
            )
        }

        console.log(`[Internal/Admins] Fetching admins for tenant: ${tenantId}`)

        // 3. Fetch Admins using getTenantContext to support both shared and isolated databases
        try {
            // Log before DB call
            console.log('[Internal/Admins] Getting tenant context...')

            // Import getTenantContext dynamically
            const { getTenantContext } = await import('@healthai/database')
            const { db } = await getTenantContext(tenantId)

            console.log('[Internal/Admins] execute db.user.findMany...')

            const admins = await db.user.findMany({
                where: {
                    tenantId: tenantId,
                    role: 'admin',
                },
                select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    email: true,
                    phone: true,
                    role: true,
                    isActive: true,
                    createdAt: true,
                },
                orderBy: {
                    createdAt: 'desc'
                }
            })

            console.log(`[Internal/Admins] Found ${admins.length} admins`)

            // Map to expected format
            const mappedAdmins = admins.map(admin => ({
                id: admin.id,
                name: `${admin.firstName} ${admin.lastName}`,
                email: admin.email,
                phone: admin.phone,
                role: admin.role,
                status: admin.isActive ? 'active' : 'inactive',
                createdAt: admin.createdAt.toISOString(),
            }))

            return NextResponse.json({
                administrators: mappedAdmins
            })
        } catch (dbError: any) {
            console.error('[Internal/Admins] Database error details:', dbError)
            return NextResponse.json(
                { error: `Database error: ${dbError.message}` },
                { status: 500 }
            )
        }

    } catch (error: any) {
        console.error('[Internal/Admins] Uncaught error:', error)
        return NextResponse.json(
            { error: `Internal server error: ${error.message}` },
            { status: 500 }
        )
    }
}
