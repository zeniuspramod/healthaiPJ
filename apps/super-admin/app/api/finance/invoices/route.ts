
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { PlatformBillingService } from "@healthai/services"
import { z } from "zod"

export async function GET(req: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user || session.user.role !== "super_admin") {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { searchParams } = new URL(req.url)
        const country = searchParams.get('country') || undefined

        const invoices = await PlatformBillingService.listInvoices(country)
        return NextResponse.json(invoices)
    } catch (error) {
        console.error("[INVOICES_LIST_ERROR]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

export async function POST(req: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user || session.user.role !== "super_admin") {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const body = await req.json()

        // Validate Input
        const schema = z.object({
            tenantId: z.string(),
            period: z.string(),
            items: z.array(z.object({
                description: z.string(),
                quantity: z.number(),
                unitPrice: z.number()
            }))
        })

        const validated = schema.parse(body)

        const invoice = await PlatformBillingService.generateInvoice(
            validated.tenantId,
            validated.items,
            validated.period
        )

        return NextResponse.json(invoice)

    } catch (error) {
        console.error("[INVOICE_GENERATION_ERROR]", error)
        if (error instanceof z.ZodError) {
            return new NextResponse(JSON.stringify((error as any).errors), { status: 400 })
        }
        return new NextResponse("Internal Error", { status: 500 })
    }
}
