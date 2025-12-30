import { NextRequest, NextResponse } from 'next/server'
import { managementDb } from '@healthai/database'

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url)
        const subdomain = searchParams.get('subdomain')

        if (!subdomain) {
            return NextResponse.json({ error: 'Subdomain required' }, { status: 400 })
        }

        // Check if subdomain exists
        const existing = await managementDb.tenant.findUnique({
            where: { subdomain }
        })

        return NextResponse.json({
            available: !existing,
            subdomain
        })

    } catch (error) {
        console.error('Subdomain check error:', error)
        return NextResponse.json({ error: 'Check failed' }, { status: 500 })
    }
}
