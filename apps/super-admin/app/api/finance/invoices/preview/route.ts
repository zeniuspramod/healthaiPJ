import { NextResponse } from "next/server"
import { withSuperAdmin } from "@/lib/super-admin-auth"
import { PlatformBillingService } from "@healthai/services"

export const dynamic = 'force-dynamic'

async function getInvoicePreview(request: Request) {
    try {
        const data = await PlatformBillingService.getBillableTenants()

        return NextResponse.json(data)
    } catch (error) {
        console.error("[INVOICE_PREVIEW_ERROR]", error)
        return NextResponse.json(
            { error: "Failed to fetch invoice preview" },
            { status: 500 }
        )
    }
}

export const GET = withSuperAdmin(getInvoicePreview)
