import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/auth"
import crypto from "crypto"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId, patientId } = body

        // Verify signature
        const generatedSignature = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET || "")
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest("hex")

        if (generatedSignature !== razorpay_signature) {
            return NextResponse.json(
                { error: "Invalid payment signature" },
                { status: 400 }
            )
        }

        // Payment verified successfully
        const { db } = await getDiagnosticTenantContext(session.user.tenantId)

        // Update payment record
        await db.payment.create({
            data: {
                tenantId: session.user.tenantId,
                orderId,
                patientId,
                totalAmount: 0, // Will be updated from order
                paidAmount: 0, // Will be updated from order
                balanceAmount: 0,
                paymentMethod: "UPI",
                paymentStatus: "COMPLETED",
                upiTransactionId: razorpay_payment_id,
            },
        })

        return NextResponse.json({
            success: true,
            paymentId: razorpay_payment_id,
        })
    } catch (error: any) {
        console.error("Error verifying payment:", error)
        return NextResponse.json(
            { error: error.message || "Failed to verify payment" },
            { status: 500 }
        )
    }
}
