import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

// POST - Validate and apply coupon code
export async function POST(req: Request) {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        // TODO: Implement coupon validation
        // The medicationDiscount model doesn't exist in the schema yet
        return NextResponse.json(
            { valid: false, message: "Coupon feature not yet implemented" },
            { status: 501 }
        )
    } catch (error) {
        console.error("[COUPON_VALIDATE]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
