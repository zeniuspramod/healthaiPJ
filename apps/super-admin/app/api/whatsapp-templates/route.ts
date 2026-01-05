import { NextRequest, NextResponse } from 'next/server'
import { GlobalWhatsAppTemplateService } from '@healthai/services'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/whatsapp-templates
 * List all global WhatsApp templates with optional filtering
 */
export async function GET(request: NextRequest) {
    try {
        const session = await getCurrentUser()
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const category = searchParams.get('category') || undefined
        const language = searchParams.get('language') || undefined
        const isRecommended = searchParams.get('isRecommended') === 'true' ? true : undefined
        const search = searchParams.get('search') || undefined

        const templates = await GlobalWhatsAppTemplateService.listTemplates({
            category,
            language,
            isRecommended,
            search
        })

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
 * Create a new global WhatsApp template
 */
export async function POST(request: NextRequest) {
    try {
        const session = await getCurrentUser()
        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()

        const template = await GlobalWhatsAppTemplateService.createTemplate(
            body,
            session.user.email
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
