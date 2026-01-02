import { NextResponse } from 'next/server'
import { CSVImportService } from '@healthai/services/src/shared/csv-import-service'

export async function GET() {
    try {
        const columns = [
            { name: 'firstName', example: 'Rajesh' },
            { name: 'lastName', example: 'Kumar' },
            { name: 'phone', example: '+919876543210' },
            { name: 'email', example: 'rajesh@email.com' },
            { name: 'age', example: '45' },
            { name: 'gender', example: 'male' },
            { name: 'city', example: 'Mumbai' },
            { name: 'pincode', example: '400001' },
            { name: 'interestedTests', example: 'Blood Test,X-Ray' },
            { name: 'budget', example: '5000-10000' },
            { name: 'notes', example: 'Referred by Dr. Sharma' }
        ]

        const csvBlob = CSVImportService.generateTemplate(columns, 'patient_leads_template.csv')

        const buffer = await csvBlob.arrayBuffer()

        return new NextResponse(buffer, {
            headers: {
                'Content-Type': 'text/csv',
                'Content-Disposition': 'attachment; filename="patient_leads_template.csv"'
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
