
import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { PlatformBillingService } from "@healthai/services"
import { z } from "zod"

export async function POST(req: NextRequest) {
    try {
        const session = await getCurrentUser()
        if (!session?.user || session.user.role !== "super_admin") {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const body = await req.json()

        const schema = z.object({
            countryCode: z.string().min(2),
            bankName: z.string().min(1),
            accountNumber: z.string().min(1),
            routingCode: z.string().min(1),
            swiftCode: z.string().optional(),
            beneficiaryName: z.string().min(1)
        })

        const validated = schema.parse(body)

        const result = await PlatformBillingService.upsertBankingDetail(validated)

        return NextResponse.json(result)
    } catch (error) {
        console.error("[BANKING_UPDATE_ERROR]", error)
        if (error instanceof z.ZodError) {
            return new NextResponse("Invalid Input", { status: 400 })
        }
        return new NextResponse("Internal Error", { status: 500 })
    }
}
