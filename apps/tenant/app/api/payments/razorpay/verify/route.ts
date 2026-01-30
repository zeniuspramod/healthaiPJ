/**
 * Razorpay Payment Verification API
 * POST /api/payments/razorpay/verify
 * 
 * Verifies a Razorpay payment signature
 */

import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import crypto from "crypto"

const RAZORPAY_SECRET_KEY = process.env.RAZORPAY_SECRET_KEY || ""

export async function POST(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
            // For demo mode
            demo_mode,
        } = body

        // Demo mode verification
        if (demo_mode || !RAZORPAY_SECRET_KEY) {
            console.log("Demo mode: Simulating successful payment verification")
            return NextResponse.json({
                verified: true,
                payment_id: razorpay_payment_id || `pay_demo_${Date.now()}`,
                order_id: razorpay_order_id,
                demo_mode: true,
            })
        }

        // Verify signature
        const generatedSignature = crypto
            .createHmac("sha256", RAZORPAY_SECRET_KEY)
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest("hex")

        const isValid = generatedSignature === razorpay_signature

        if (!isValid) {
            return NextResponse.json(
                { verified: false, error: "Invalid payment signature" },
                { status: 400 }
            )
        }

        return NextResponse.json({
            verified: true,
            payment_id: razorpay_payment_id,
            order_id: razorpay_order_id,
        })
    } catch (error) {
        console.error("Error verifying Razorpay payment:", error)
        return NextResponse.json(
            { error: "Failed to verify payment" },
            { status: 500 }
        )
    }
}
