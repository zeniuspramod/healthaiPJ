import { NextRequest, NextResponse } from 'next/server'
import { WhatsAppTemplateService } from '@healthai/services'
import { auth } from '@/lib/auth'

/**
 * GET /api/whatsapp-templates/[id]
 * Get a single WhatsApp template
 */
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params
        const template = await WhatsAppTemplateService.getTemplate(
            session.user.tenantId,
            id
        )

        if (!template) {
            return NextResponse.json({ error: 'Template not found' }, { status: 404 })
        }

        return NextResponse.json(template)
    } catch (error) {
        console.error('Error fetching WhatsApp template:', error)
        return NextResponse.json(
            { error: 'Template not found' },
            { status: 404 }
        )
    }
}

/**
 * PUT /api/whatsapp-templates/[id]
 * Update a WhatsApp template
 */
export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params
        const body = await request.json()

        const template = await WhatsAppTemplateService.updateTemplate(
            session.user.tenantId,
            id,
            body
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
 * Delete a WhatsApp template
 */
export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params
        await WhatsAppTemplateService.deleteTemplate(session.user.tenantId, id)

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Error deleting WhatsApp template:', error)
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Failed to delete template' },
            { status: 500 }
        )
    }
}
