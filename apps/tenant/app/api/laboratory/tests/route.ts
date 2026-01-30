import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"
import { withLicense } from "@/lib/middleware/license-validation"

// GET /api/laboratory/tests - Get all lab tests
export const GET = withLicense('laboratory', async (request: Request) => {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const category = searchParams.get("category")
        const search = searchParams.get("search")

        const where: any = {
            tenantId: session.user.tenantId,
        }

        if (category && category !== "all") {
            where.category = category
        }

        if (search) {
            where.OR = [
                { name: { contains: search, mode: "insensitive" } },
                { code: { contains: search, mode: "insensitive" } },
                { description: { contains: search, mode: "insensitive" } },
            ]
        }

        const db = await getDbClient();
        const tests = await db.labTest.findMany({
            where,
            orderBy: [{ category: "asc" }, { name: "asc" }],
        })

        // Apply Pricing Overrides if rateListId is provided
        const rateListId = searchParams.get("rateListId")
        if (rateListId) {
            const { RateListService } = await import("@healthai/services")
            const service = new RateListService(db, session.user.tenantId)
            const priceMap = await service.getEffectivePrices(rateListId)

            const overriddenTests = tests.map(test => ({
                ...test,
                price: priceMap.has(test.id) ? priceMap.get(test.id)! : test.price,
                originalPrice: priceMap.has(test.id) ? test.price : undefined // Optional: show strikethrough logic?
            }))
            return NextResponse.json(overriddenTests)
        }

        return NextResponse.json(tests)
    } catch (error) {
        console.error("Error fetching lab tests:", error)
        return NextResponse.json({ error: "Failed to fetch lab tests" }, { status: 500 })
    }
})

// POST /api/laboratory/tests - Create new lab test (admin only)
export const POST = withLicense('laboratory', async (request: Request) => {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        // Check if user is admin
        if (session.user.role !== "admin" && session.user.role !== "super_admin") {
            return NextResponse.json({ error: "Forbidden - Admin access required" }, { status: 403 })
        }

        const body = await request.json()
        const {
            code,
            name,
            category,
            sampleType,
            description,
            normalRange,
            unit,
            turnaroundTime,
            price,
            requiresFasting,
            instructions,
        } = body

        // Validate required fields
        if (!code || !name || !category || !sampleType || !description || !turnaroundTime || !price) {
            return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
        }

        const db = await getDbClient();

        const test = await db.labTest.create({
            data: {
                tenantId: session.user.tenantId,
                code,
                name,
                category,
                sampleType,
                description,
                normalRange,
                unit,
                turnaround: parseInt(turnaroundTime),
                price: parseFloat(price),
                requiresFasting: requiresFasting || false,
                instructions,
            },
        })

        return NextResponse.json(test, { status: 201 })
    } catch (error: any) {
        console.error("Error creating lab test:", error)

        // Handle unique constraint violation
        if (error.code === "P2002") {
            return NextResponse.json({ error: "Test code already exists" }, { status: 409 })
        }

        return NextResponse.json({ error: "Failed to create lab test" }, { status: 500 })
    }
})
