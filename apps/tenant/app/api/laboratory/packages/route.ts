import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"
import { withLicense } from "@/lib/middleware/license-validation"

// POST /api/laboratory/packages
export const POST = withLicense('laboratory', async (request: Request) => {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        if (session.user.role !== "admin" && session.user.role !== "super_admin") {
            return NextResponse.json({ error: "Forbidden - Admin access required" }, { status: 403 })
        }

        const body = await request.json()
        const { name, code, description, price, testIds, active } = body

        if (!name || !price || !testIds || testIds.length === 0) {
            return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
        }

        const db = await getDbClient();
        // Calculate total duration from selected tests
        const selectedTests = await db.labTest.findMany({
            where: {
                id: { in: testIds },
                tenantId: session.user.tenantId
            },
            select: { durationMinutes: true }
        })

        const totalDuration = selectedTests.reduce((sum, test) => sum + test.durationMinutes, 0)

        // Create the package
        const labPackage = await db.labPackage.create({
            data: {
                name,
                description,
                price: parseFloat(price),
                tenantId: session.user.tenantId!,
                isActive: active ?? true,
                durationMinutes: totalDuration, // Store aggregated duration
                tests: {
                    connect: testIds.map((testId: string) => ({ id: testId }))
                }
            },
            include: {
                tests: true
            }
        })

        return NextResponse.json(labPackage)

    } catch (error: any) {
        console.error("Error creating lab package:", error)
        if (error.code === 'P2002') {
            return NextResponse.json({ error: "A package with this code already exists" }, { status: 409 })
        }
        return NextResponse.json({ error: "Failed to create lab package" }, { status: 500 })
    }
})

// GET /api/laboratory/packages
export const GET = withLicense('laboratory', async (request: Request) => {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const activeOnly = searchParams.get("active") === "true"

        const db = await getDbClient();

        const packages = await db.labPackage.findMany({
            where: {
                tenantId: session.user.tenantId,
                ...(activeOnly ? { isActive: true } : {})
            },
            include: {
                tests: true
            },
            orderBy: {
                createdAt: 'desc'
            }
        })

        return NextResponse.json(packages)

    } catch (error) {
        console.error("Error fetching lab packages:", error)
        return NextResponse.json({ error: "Failed to fetch lab packages" }, { status: 500 })
    }
})
