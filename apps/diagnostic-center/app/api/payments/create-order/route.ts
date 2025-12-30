import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/auth"
import Razorpay from "razorpay"

// Initialize Razorpay
const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || "",
    key_secret: process.env.RAZORPAY_KEY_SECRET || "",
})

export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()
        const { amount, currency = "INR", receipt, notes } = body

        if (!amount) {
            return NextResponse.json(
                { error: "Amount is required" },
                { status: 400 }
            )
        }

        // Create Razorpay order
        const order = await razorpay.orders.create({
            amount: Math.round(amount * 100), // Amount in paise
            currency,
            receipt: receipt || `receipt_${Date.now()}`,
            notes: notes || {},
        })

        return NextResponse.json({
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            keyId: process.env.RAZORPAY_KEY_ID,
        })
    } catch (error: any) {
        console.error("Error creating Razorpay order:", error)
        return NextResponse.json(
            { error: error.message || "Failed to create payment order" },
            { status: 500 }
        )
    }
}
