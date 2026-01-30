import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

// GET - Fetch active discounts
export async function GET(req: Request) {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        // TODO: Implement discounts
        // The medicationDiscount model doesn't exist in the schema yet
        return NextResponse.json([])
    } catch (error) {
        console.error("[DISCOUNTS_GET]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

// POST - Create new discount
export async function POST(req: Request) {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        // Only admins can create discounts
        if (session.user.role !== "admin") {
            return new NextResponse("Forbidden", { status: 403 })
        }

        // TODO: Implement discount creation
        // The medicationDiscount model doesn't exist in the schema yet
        return new NextResponse("Discount feature not yet implemented", { status: 501 })
    } catch (error) {
        console.error("[DISCOUNTS_POST]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
