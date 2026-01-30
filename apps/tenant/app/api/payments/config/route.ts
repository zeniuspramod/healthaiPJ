/**
 * Payment Configuration API
 * GET /api/payments/config
 * 
 * Returns payment configuration for the tenant
 */

import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"

export async function GET(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        // In a real implementation, this would be fetched from tenant configuration
        const config = {
            defaultProvider: process.env.PAYMENT_GATEWAY_PROVIDER || "razorpay",
            providers: {
                razorpay: {
                    enabled: true,
                    testMode: !process.env.RAZORPAY_API_KEY || process.env.RAZORPAY_TEST_MODE === "true",
                    keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "",
                    methods: ["credit_card", "debit_card", "upi", "net_banking", "wallet", "qr_scanner"],
                },
                manual: {
                    enabled: true,
                    methods: ["cash"],
                },
            },
            currency: process.env.DEFAULT_CURRENCY || "INR",
            currencySymbol: process.env.CURRENCY_SYMBOL || "₹",
            taxEnabled: process.env.TAX_ENABLED === "true",
            taxRate: parseFloat(process.env.TAX_RATE || "0"),
        }

        return NextResponse.json(config)
    } catch (error) {
        console.error("Error fetching payment config:", error)
        return NextResponse.json(
            { error: "Failed to fetch payment configuration" },
            { status: 500 }
        )
    }
}
