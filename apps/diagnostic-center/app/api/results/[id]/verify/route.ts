import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params
        const tenantId = session.user.tenantId
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Update report status to verified
        const report = await db.labResult.update({
            where: { id },
            data: {
                status: 'verified',
                verifiedBy: session.user.id,
                verifiedAt: new Date()
            },
            include: {
                patient: {
                    select: {
                        firstName: true,
                        lastName: true
                    }
                }
            }
        })

        // Emit Socket.IO event
        const { SocketEvents } = await import('@/lib/socket/socket-events')
        SocketEvents.emitLabResultVerified(tenantId, {
            reportId: report.id,
            reportNumber: report.reportNumber,
            patientName: `${report.patient.firstName} ${report.patient.lastName}`
        })

        return NextResponse.json({
            success: true,
            report
        })
    } catch (error: any) {
        console.error("Error verifying report:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
