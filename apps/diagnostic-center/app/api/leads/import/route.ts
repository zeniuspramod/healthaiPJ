import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from "@/lib/auth"
import { LeadService } from '@healthai/services'
import { CSVImportService } from '@healthai/services'

export async function POST(req: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const formData = await req.formData()
        const file = formData.get('file') as File

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 })
        }

        const tenantId = user.tenantId

        // Parse CSV
        const parseResult = await CSVImportService.parseCSV(file, {
            requiredColumns: ['firstName', 'lastName', 'phone'],
            optionalColumns: ['email', 'age', 'gender', 'city', 'pincode', 'interestedTests', 'budget', 'notes'],
            validators: {
                email: (val) => !val || CSVImportService.isValidEmail(val),
                phone: CSVImportService.isValidPhone
            }
        })

        // Create import batch
        const batch = await LeadService.createImportBatch(tenantId, {
            fileName: file.name,
            totalRows: parseResult.totalRows,
            importedBy: user.id!
        })

        let successCount = 0
        let duplicateCount = 0

        if (parseResult.data.length > 0) {
            // Check for duplicates
            const existingLeads = await LeadService.checkDuplicates(
                tenantId,
                parseResult.data.map(d => ({ phone: d.phone, email: d.email }))
            )

            // Filter out duplicates
            const { duplicates, unique } = CSVImportService.detectDuplicates(
                parseResult.data,
                existingLeads,
                ['phone']
            )

            duplicateCount = duplicates.length

            // Bulk create unique leads
            if (unique.length > 0) {
                const leadsToCreate = unique.map(lead => ({
                    ...lead,
                    phone: CSVImportService.normalizePhone(lead.phone),
                    whatsappNumber: lead.phone ? CSVImportService.normalizePhone(lead.phone) : undefined,
                    age: lead.age ? parseInt(lead.age, 10) : undefined,
                    interestedTests: lead.interestedTests ? lead.interestedTests.split(',').map((t: string) => t.trim()) : [],
                    interestedPackages: [],
                    source: 'manual_upload',
                    importBatchId: batch.id,
                    importedAt: new Date(),
                    importedBy: user.id!
                }))

                const result = await LeadService.bulkCreateLeads(tenantId, leadsToCreate)
                successCount = result.count
            }
        }

        // Update batch stats
        await LeadService.updateImportBatch(tenantId, batch.id, {
            successCount,
            errorCount: parseResult.errors.length,
            duplicateCount,
            errors: parseResult.errors.length > 0 ? parseResult.errors : null
        })

        return NextResponse.json({
            batchId: batch.id,
            totalRows: parseResult.totalRows,
            successCount,
            errorCount: parseResult.errors.length,
            duplicateCount,
            errors: parseResult.errors
        })
    } catch (error: any) {
        console.error('[API] Lead import error:', error)
        return NextResponse.json(
            { error: error.message || 'Failed to import leads' },
            { status: 500 }
        )
    }
}
