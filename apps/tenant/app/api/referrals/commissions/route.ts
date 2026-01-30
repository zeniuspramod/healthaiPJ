import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"
import { withLicense } from "@/lib/middleware/license-validation"
import * as z from "zod"

const createRuleSchema = z.object({
    referringProviderId: z.string().optional(), // If null, global
    testId: z.string().optional(),
    packageId: z.string().optional(),
    type: z.enum(['PERCENTAGE', 'FIXED']),
    value: z.coerce.number().min(0),
})

// GET /api/referrals/commissions
export const GET = withLicense('laboratory', async (request: Request) => {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const db = await getDbClient();
        const rules = await db.commissionRule.findMany({
            where: {
                tenantId: session.user.tenantId,
            },
            include: {
                referringProvider: true
            },
            orderBy: { createdAt: 'desc' }
        })

        return NextResponse.json(rules)
    } catch (error) {
        console.error("Error fetching commission rules:", error)
        return NextResponse.json({ error: "Failed to fetch rules" }, { status: 500 })
    }
})

// POST /api/referrals/commissions
export const POST = withLicense('laboratory', async (request: Request) => {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()
        const validatedData = createRuleSchema.parse(body)

        const db = await getDbClient();

        const rule = await db.commissionRule.create({
            data: {
                ...validatedData,
                tenantId: session.user.tenantId,
            }
        })

        return NextResponse.json(rule)
    } catch (error: any) {
        console.error("Error creating commission rule:", error)
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: "Validation failed", details: (error as any).errors }, { status: 400 })
        }
        return NextResponse.json({ error: "Failed to create rule" }, { status: 500 })
    }
})
