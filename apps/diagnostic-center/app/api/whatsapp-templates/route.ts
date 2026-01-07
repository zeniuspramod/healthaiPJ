import { NextRequest, NextResponse } from 'next/server'
import { WhatsAppTemplateService } from '@healthai/services'
import { auth, getCurrentUser } from '@/lib/auth'

/**
 * GET /api/whatsapp-templates
 * List all WhatsApp templates for the tenant
 */
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const category = searchParams.get('category') || undefined
        const isActive = searchParams.get('isActive') === 'true' ? true : undefined

        const templates = await WhatsAppTemplateService.listTemplates(
            user.tenantId,
            { category, isActive }
        )

        return NextResponse.json(templates)
    } catch (error) {
        console.error('Error fetching WhatsApp templates:', error)
        return NextResponse.json(
            { error: 'Failed to fetch templates' },
            { status: 500 }
        )
    }
}

/**
 * POST /api/whatsapp-templates
 * Create a new custom WhatsApp template
 */
export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()

        const template = await WhatsAppTemplateService.createTemplate(
            user.tenantId,
            body
        )

        return NextResponse.json(template, { status: 201 })
    } catch (error) {
        console.error('Error creating WhatsApp template:', error)
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Failed to create template' },
            { status: 500 }
        )
    }
}
