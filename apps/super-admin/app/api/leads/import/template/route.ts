import { NextRequest, NextResponse } from 'next/server'
import { CSVImportService } from '@healthai/services'

export async function GET() {
    try {
        const columns = [
            { name: 'organizationName', example: 'ABC Diagnostics' },
            { name: 'contactName', example: 'John Doe' },
            { name: 'email', example: 'john@abc.com' },
            { name: 'phone', example: '+919876543210' },
            { name: 'type', example: 'diagnostic_center' },
            { name: 'city', example: 'Mumbai' },
            { name: 'state', example: 'Maharashtra' },
            { name: 'country', example: 'IN' },
            { name: 'interestedPlan', example: 'professional' },
            { name: 'estimatedBudget', example: '25000-50000' },
            { name: 'timeline', example: '1_month' },
            { name: 'notes', example: 'Interested in enterprise features' }
        ]

        const csvBlob = CSVImportService.generateTemplate(columns, 'tenant_leads_template.csv')

        const buffer = await csvBlob.arrayBuffer()

        return new NextResponse(buffer, {
            headers: {
                'Content-Type': 'text/csv',
                'Content-Disposition': 'attachment; filename="tenant_leads_template.csv"'
            }
        })
    } catch (error: any) {
        console.error('[API] Template generation error:', error)
        return NextResponse.json(
            { error: 'Failed to generate template' },
            { status: 500 }
        )
    }
}
