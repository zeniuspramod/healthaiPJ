import { NextRequest, NextResponse } from 'next/server'
import { WhatsAppTemplateService } from '@healthai/services'
import { auth, getCurrentUser } from '@/lib/auth'

/**
 * POST /api/whatsapp-templates/sync
 * Sync templates from global templates
 */
export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()
        const { templateIds } = body

        if (!templateIds || !Array.isArray(templateIds)) {
            return NextResponse.json(
                { error: 'Template IDs array required' },
                { status: 400 }
            )
        }

        const synced = []
        for (const templateId of templateIds) {
            try {
                const template = await WhatsAppTemplateService.importGlobalTemplate(
                    user.tenantId,
                    templateId
                )
                synced.push(template)
            } catch (error) {
                console.error(`Failed to sync template ${templateId}:`, error)
            }
        }

        return NextResponse.json({
            success: true,
            synced: synced.length,
            templates: synced
        })
    } catch (error) {
        console.error('Error syncing WhatsApp templates:', error)
        return NextResponse.json(
            { error: 'Failed to sync templates' },
            { status: 500 }
        )
    }
}
