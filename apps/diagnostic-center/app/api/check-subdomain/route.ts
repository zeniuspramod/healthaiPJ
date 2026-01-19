import { NextRequest, NextResponse } from 'next/server'
import { TenantService } from '@healthai/services'

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url)
        const subdomain = searchParams.get('subdomain')

        if (!subdomain) {
            return NextResponse.json({ error: 'Subdomain required' }, { status: 400 })
        }

        // Check if subdomain exists using service layer
        const existing = await TenantService.getTenantBySubdomain(subdomain)

        return NextResponse.json({
            available: !existing,
            subdomain
        })

    } catch (error) {
        if (error instanceof Error) {
            return NextResponse.json({ error: error.message }, { status: 500 })
        }
        return NextResponse.json({ error: 'Check failed' }, { status: 500 })
    }
}
