import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function POST(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const formData = await req.formData()
        const file = formData.get('file') as File

        if (!file) {
            return new NextResponse("No file provided", { status: 400 })
        }

        const text = await file.text()
        const lines = text.split('\n')
        const headers = lines[0].split(',').map(h => h.trim())

        const { db } = await getDiagnosticTenantContext(session.user.tenantId)

        const imported = []
        const errors = []

        for (let i = 1; i < lines.length; i++) {
            if (!lines[i].trim()) continue

            try {
                const values = lines[i].split(',')
                const test: any = {}

                headers.forEach((header, index) => {
                    const value = values[index]?.trim()
                    if (!value) return

                    // Parse different data types
                    if (header === 'mrp' || header === 'b2bPrice' || header === 'homeCollectionCharge' ||
                        header === 'gstRate' || header === 'criticalValueMin' || header === 'criticalValueMax') {
                        test[header] = parseFloat(value)
                    } else if (header === 'turnaroundTime') {
                        test[header] = parseInt(value)
                    } else if (header === 'nablAccredited' || header === 'capAccredited' ||
                        header === 'requiresFasting' || header === 'requiresConsent' ||
                        header === 'ayushmanEligible' || header === 'isActive') {
                        test[header] = value.toLowerCase() === 'true'
                    } else {
                        test[header] = value
                    }
                })

                // Add tenant ID
                test.tenantId = session.user.tenantId

                // Set defaults
                if (test.isActive === undefined) test.isActive = true
                if (test.nablAccredited === undefined) test.nablAccredited = false
                if (test.capAccredited === undefined) test.capAccredited = false
                if (test.ayushmanEligible === undefined) test.ayushmanEligible = false
                if (test.requiresFasting === undefined) test.requiresFasting = false
                if (test.requiresConsent === undefined) test.requiresConsent = false
                if (test.homeCollectionCharge === undefined) test.homeCollectionCharge = 0
                if (test.gstRate === undefined) test.gstRate = 5.0

                // Validate required fields
                if (!test.code || !test.name || !test.category || !test.mrp ||
                    !test.sampleType || !test.turnaroundTime) {
                    errors.push({
                        line: i + 1,
                        error: 'Missing required fields',
                        data: test
                    })
                    continue
                }

                // Upsert the test
                await db.labTest.upsert({
                    where: { code: test.code },
                    update: test,
                    create: test
                })

                imported.push(test.code)
            } catch (error: any) {
                errors.push({
                    line: i + 1,
                    error: error.message,
                    data: lines[i]
                })
            }
        }

        return NextResponse.json({
            success: true,
            imported: imported.length,
            errors: errors.length,
            details: { imported, errors }
        })
    } catch (error: any) {
        console.error("Error importing lab tests:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
