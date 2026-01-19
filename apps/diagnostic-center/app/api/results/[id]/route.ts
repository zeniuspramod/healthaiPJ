import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const user = await getCurrentUser()
    if (!user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params
        const tenantId = user.tenantId
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Fetch report with all details
        const report = await db.labResult.findUnique({
            where: { id },
            include: {
                patient: {
                    select: {
                        firstName: true,
                        lastName: true,
                        mrn: true,
                        dateOfBirth: true,
                        gender: true
                    }
                },
                order: {
                    select: {
                        orderNumber: true,
                        referringProvider: {
                            select: {
                                name: true
                            }
                        }
                    }
                },
                items: {
                    select: {
                        id: true,
                        testId: true,
                        testName: true,
                        parameter: true,
                        value: true,
                        unit: true,
                        normalRange: true,
                        flag: true,
                        isCritical: true
                    }
                }
            }
        })

        if (!report) {
            return new NextResponse("Report not found", { status: 404 })
        }

        if (report.tenantId !== tenantId) {
            return new NextResponse("Forbidden", { status: 403 })
        }

        // Get tenant config from diagnostic database
        const tenantConfig = await db.tenantConfig.findUnique({
            where: { tenantId },
            select: {
                tenantName: true
            }
        })

        // Get tenant billing profile from management database for address/GST
        const { managementDb } = await import('@healthai/database')
        const billingProfile = await managementDb.billingProfile.findUnique({
            where: { tenantId }
        })

        // Fetch authoritative Test Names using testIds from result items
        // This fixes the issue where testName in items might be the parameter name
        const testIds = Array.from(new Set(report.items.map(item => item.testId).filter(id => !!id))) as string[]

        let testNamesMap: Record<string, string> = {}

        if (testIds.length > 0) {
            const labTests = await db.labTest.findMany({
                where: { id: { in: testIds } },
                select: { id: true, name: true }
            })
            testNamesMap = Object.fromEntries(labTests.map(t => [t.id, t.name]))
        }

        return NextResponse.json({
            report,
            testNamesMap,
            tenant: {
                name: billingProfile?.legalName || tenantConfig?.tenantName || 'Diagnostic Center', // Prefer Legal Name
                address: billingProfile ?
                    [billingProfile.addressLine1, billingProfile.addressLine2, billingProfile.city, billingProfile.state, billingProfile.postalCode].filter(Boolean).join(', ') : '',
                phone: '',
                email: '',
                gstin: billingProfile?.taxId || ''
            }
        })
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error'
        return new NextResponse(message, { status: 500 })
    }
}
