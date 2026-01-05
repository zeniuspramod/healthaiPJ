import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'

import Razorpay from "razorpay"



export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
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

        // Initialize Razorpay
        const razorpay = new Razorpay({
            key_id: process.env.RAZORPAY_KEY_ID || "",
            key_secret: process.env.RAZORPAY_KEY_SECRET || "",
        })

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
