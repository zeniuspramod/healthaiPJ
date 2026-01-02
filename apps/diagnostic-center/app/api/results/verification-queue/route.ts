
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function GET(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const tenantId = session.user.tenantId
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Fetch lab results (reports) - only draft and verified (exclude released)
        const reports = await db.labResult.findMany({
            where: {
                tenantId,
                status: {
                    in: ["draft", "verified"] // Exclude released
                }
            },
            include: {
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        mrn: true
                    }
                },
                order: {
                    select: {
                        orderNumber: true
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
            },
            orderBy: {
                updatedAt: 'asc'
            }
        })

        // Transform to verification queue format
        const verificationQueue = reports.map(report => {
            // Check for critical values
            const hasCriticalValues = report.items?.some(item => item.isCritical) || false

            return {
                id: report.id,
                reportNumber: report.reportNumber,
                patientName: `${report.patient.firstName} ${report.patient.lastName}`,
                mrn: report.patient.mrn,
                tests: report.items?.map(item => item.testName) || [],
                status: report.status,
                priority: hasCriticalValues ? 'urgent' : 'normal',
                submittedBy: 'Lab Technician',
                submittedAt: report.updatedAt.toISOString(),
                hasCriticalValues
            }
        })

        return NextResponse.json(verificationQueue)

    } catch (error: any) {
        console.error("Error fetching verification queue:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
