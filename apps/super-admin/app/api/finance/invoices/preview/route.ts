
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { PlatformBillingService } from "@healthai/services"

export async function GET(req: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user || session.user.role !== "super_admin") {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const data = await PlatformBillingService.getBillableTenants()
        return NextResponse.json(data)
    } catch (error) {
        console.error("[INVOICE_PREVIEW_ERROR]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
