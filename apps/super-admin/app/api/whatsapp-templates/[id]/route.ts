import { NextRequest, NextResponse } from 'next/server'
import { GlobalWhatsAppTemplateService } from '@healthai/services'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/whatsapp-templates/[id]
 * Get a single global WhatsApp template
 */
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getCurrentUser()
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params
        const template = await GlobalWhatsAppTemplateService.getTemplate(id)

        return NextResponse.json(template)
    } catch (error) {
        console.error('Error fetching WhatsApp template:', error)
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Template not found' },
            { status: 404 }
        )
    }
}

/**
 * PUT /api/whatsapp-templates/[id]
 * Update a global WhatsApp template
 */
export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getCurrentUser()
        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params
        const body = await request.json()

        const template = await GlobalWhatsAppTemplateService.updateTemplate(
            id,
            body,
            session.user.email
        )

        return NextResponse.json(template)
    } catch (error) {
        console.error('Error updating WhatsApp template:', error)
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Failed to update template' },
            { status: 500 }
        )
    }
}

/**
 * DELETE /api/whatsapp-templates/[id]
 * Delete a global WhatsApp template
 */
export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getCurrentUser()
        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params
        await GlobalWhatsAppTemplateService.deleteTemplate(id, session.user.email)

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Error deleting WhatsApp template:', error)
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Failed to delete template' },
            { status: 500 }
        )
    }
}
