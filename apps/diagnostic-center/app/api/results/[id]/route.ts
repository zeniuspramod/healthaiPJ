import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params
        const tenantId = session.user.tenantId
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

        return NextResponse.json({
            report,
            tenant: {
                name: tenantConfig?.tenantName || 'Diagnostic Center',
                address: '', // Not stored in TenantConfig
                phone: '',   // Not stored in TenantConfig
                email: ''    // Not stored in TenantConfig
            }
        })
    } catch (error: any) {
        console.error("Error fetching report:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
