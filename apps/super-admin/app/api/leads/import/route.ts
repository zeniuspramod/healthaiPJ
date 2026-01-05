import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { managementDb } from '@healthai/database'
import { CSVImportService, PlatformLeadService } from '@healthai/services'
import { getCurrentUser } from '@/lib/auth'

export async function POST(req: NextRequest) {
    try {
        const session = await getCurrentUser()
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const formData = await req.formData()
        const file = formData.get('file') as File

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 })
        }

        // Parse CSV
        const parseResult = await CSVImportService.parseCSV(file, {
            requiredColumns: ['organizationName', 'contactName', 'email', 'phone', 'type'],
            optionalColumns: ['city', 'state', 'country', 'interestedPlan', 'estimatedBudget', 'timeline', 'notes'],
            validators: {
                email: CSVImportService.isValidEmail,
                phone: CSVImportService.isValidPhone
            }
        })

        // Create import batch
        const batch = await PlatformLeadService.createImportBatch({
            fileName: file.name,
            totalRows: parseResult.totalRows,
            importedBy: session.user.id!
        })

        let successCount = 0
        let duplicateCount = 0

        if (parseResult.data.length > 0) {
            // Check for duplicates
            const existingLeads = await PlatformLeadService.checkDuplicates(
                parseResult.data.map(d => ({ email: d.email, phone: d.phone }))
            )

            // Filter out duplicates
            const { duplicates, unique } = CSVImportService.detectDuplicates(
                parseResult.data,
                existingLeads,
                ['email', 'phone']
            )

            duplicateCount = duplicates.length

            // Bulk create unique leads
            if (unique.length > 0) {
                const leadsToCreate = unique.map(lead => ({
                    ...lead,
                    phone: CSVImportService.normalizePhone(lead.phone),
                    source: 'manual_upload',
                    importBatchId: batch.id,
                    importedAt: new Date(),
                    importedBy: session.user.id!
                }))

                const result = await PlatformLeadService.bulkCreateLeads(leadsToCreate)
                successCount = result.count
            }
        }

        // Update batch stats
        await PlatformLeadService.updateImportBatch(batch.id, {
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
