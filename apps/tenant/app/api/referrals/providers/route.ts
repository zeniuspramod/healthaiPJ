import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"
import { withLicense } from "@/lib/middleware/license-validation"
import * as z from "zod"

const createProviderSchema = z.object({
    name: z.string().min(2),
    clinicName: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().email().optional().or(z.literal("")),
    address: z.string().optional(),
})

// GET /api/referrals/providers
export const GET = withLicense('laboratory', async (request: Request) => {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const query = searchParams.get('query') || ''
        const activeOnly = searchParams.get('active') === 'true'

        const db = await getDbClient();
        const providers = await db.referringProvider.findMany({
            where: {
                tenantId: session.user.tenantId,
                isActive: activeOnly ? true : undefined,
                OR: query ? [
                    { name: { contains: query, mode: 'insensitive' } },
                    { clinicName: { contains: query, mode: 'insensitive' } },
                    { phone: { contains: query } }
                ] : undefined
            },
            orderBy: { name: 'asc' },
            take: 50
        })

        return NextResponse.json(providers)
    } catch (error) {
        console.error("Error fetching referring providers:", error)
        return NextResponse.json({ error: "Failed to fetch providers" }, { status: 500 })
    }
})

// POST /api/referrals/providers
export const POST = withLicense('laboratory', async (request: Request) => {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()
        const validatedData = createProviderSchema.parse(body)

        const db = await getDbClient();

        const provider = await db.referringProvider.create({
            data: {
                ...validatedData,
                tenantId: session.user.tenantId,
                isActive: true
            }
        })

        return NextResponse.json(provider)
    } catch (error: any) {
        console.error("Error creating referring provider:", error)
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: "Validation failed", details: (error as any).errors }, { status: 400 })
        }
        return NextResponse.json({ error: "Failed to create provider" }, { status: 500 })
    }
})
