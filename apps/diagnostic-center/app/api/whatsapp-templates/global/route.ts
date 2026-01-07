import { NextRequest, NextResponse } from 'next/server'
import { WhatsAppTemplateService } from '@healthai/services'
import { auth, getCurrentUser } from '@/lib/auth'

/**
 * GET /api/whatsapp-templates/global
 * Browse available global templates
 */
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const templates = await WhatsAppTemplateService.browseGlobalTemplates()

        return NextResponse.json(templates)
    } catch (error) {
        console.error('Error fetching global WhatsApp templates:', error)
        return NextResponse.json(
            { error: 'Failed to fetch global templates' },
            { status: 500 }
        )
    }
}
