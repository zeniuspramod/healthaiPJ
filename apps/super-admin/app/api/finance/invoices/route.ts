import { NextResponse } from "next/server"
import { withSuperAdmin } from "@/lib/super-admin-auth"
import { PlatformBillingService } from "@healthai/services"
import { z } from "zod"

async function listInvoices(req: Request) {
    try {
        const { searchParams } = new URL(req.url)
        const country = searchParams.get('country') || undefined

        const invoices = await PlatformBillingService.listInvoices(country)
        return NextResponse.json(invoices)
    } catch (error) {
        console.error("[INVOICES_LIST_ERROR]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

async function createInvoice(req: Request) {
    try {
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

export const GET = withSuperAdmin(listInvoices)
export const POST = withSuperAdmin(createInvoice)
