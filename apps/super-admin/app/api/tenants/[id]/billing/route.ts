import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'
import { PlatformBillingService } from "@healthai/services"
import { z } from "zod"

export async function GET(
    req: NextRequest,
    props: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getCurrentUser()
        if (!session?.user || session.user.role !== "super_admin") {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const params = await props.params
        const profile = await PlatformBillingService.getBillingProfile(params.id)
        return NextResponse.json(profile || {}) // Return empty object if no profile yet
    } catch (error) {
        console.error("[Billing_PROFILE_GET_ERROR]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

export async function PUT(
    req: NextRequest,
    props: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getCurrentUser()
        if (!session?.user || session.user.role !== "super_admin") {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const params = await props.params
        const body = await req.json()

        const schema = z.object({
            legalName: z.string().min(1),
            taxId: z.string().optional(),
            country: z.string(),
            state: z.string().optional(),
            city: z.string().optional(),
            addressLine1: z.string().optional(),
            postalCode: z.string().optional()
        })

        const validated = schema.parse(body)

        const updated = await PlatformBillingService.upsertBillingProfile(params.id, validated)
        return NextResponse.json(updated)

    } catch (error) {
        console.error("[BILLING_PROFILE_UPDATE_ERROR]", error)
        if (error instanceof z.ZodError) {
            return new NextResponse(JSON.stringify((error as any).errors), { status: 400 })
        }
        return new NextResponse("Internal Error", { status: 500 })
    }
}
