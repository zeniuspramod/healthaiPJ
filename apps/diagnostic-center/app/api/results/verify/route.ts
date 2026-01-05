import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function POST(req: NextRequest) {
    const user = await getCurrentUser()
    if ( !user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { labOrderId, signature, comments } = await req.json()

        if (!labOrderId) {
            return new NextResponse("Lab Order ID is required", { status: 400 })
        }

        const { db } = await getDiagnosticTenantContext(user.tenantId)

        // Update lab order
        await db.labOrder.update({
            where: { id: labOrderId },
            data: {
                status: 'verified',
                verifiedBy: user.id,
                verifiedAt: new Date(),
                verificationComments: comments || null,
                digitalSignature: signature || null
            }
        })

        // Update all results for this order
        await db.labResult.updateMany({
            where: { labOrderId },
            data: {
                status: 'verified',
                verifiedBy: user.id,
                verifiedAt: new Date()
            }
        })

        return NextResponse.json({
            success: true,
            message: 'Results verified successfully'
        })
    } catch (error: any) {
        console.error("Error verifying results:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
