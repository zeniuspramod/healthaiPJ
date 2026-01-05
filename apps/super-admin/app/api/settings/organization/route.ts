
import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { PlatformBillingService } from "@healthai/services"
import { z } from "zod"

export async function GET(req: NextRequest) {
    try {
        const session = await getCurrentUser()
        console.log("[SETTINGS_DEBUG] Session:", JSON.stringify(session, null, 2))

        if (!session?.user || session.user.role !== "super_admin") {
            console.log("[SETTINGS_DEBUG] Unauthorized. User:", session?.user)
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const settings = await PlatformBillingService.getPlatformSettings()
        return NextResponse.json(settings || {})
    } catch (error) {
        console.error("[SETTINGS_ORG_GET_ERROR]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

export async function PUT(req: NextRequest) {
    try {
        const session = await getCurrentUser()
        if (!session?.user || session.user.role !== "super_admin") {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const body = await req.json()

        // Validate
        const schema = z.object({
            companyName: z.string().min(1, "Company Name is required"),
            taxId: z.string().optional(),
            country: z.string(),
            state: z.string().optional(),
            city: z.string().optional(),
            addressLine1: z.string().optional(),
            postalCode: z.string().optional()
        })

        const validated = schema.parse(body)

        const updated = await PlatformBillingService.upsertPlatformSettings(validated)
        return NextResponse.json(updated)

    } catch (error) {
        console.error("[SETTINGS_ORG_UPDATE_ERROR]", error)
        if (error instanceof z.ZodError) {
            return new NextResponse(JSON.stringify((error as any).errors), { status: 400 })
        }
        return new NextResponse("Internal Error", { status: 500 })
    }
}
