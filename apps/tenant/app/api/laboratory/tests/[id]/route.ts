import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { db } from "@/lib/db"
import { withLicense } from "@/lib/middleware/license-validation"

// PUT /api/laboratory/tests/[id] - Update lab test
export const PUT = withLicense('laboratory', async (request: NextRequest, { params }: { params: { id: string } }) => {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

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
            durationMinutes,
        } = body

        // Validate required fields
        if (!code || !name || !category || !price) {
            return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
        }

        const test = await db.labTest.update({
            where: {
                id: params.id,
                tenantId: session.user.tenantId, // Ensure ownership
            },
            data: {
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
                durationMinutes: durationMinutes ? parseInt(durationMinutes) : 15,
            },
        })

        return NextResponse.json(test)
    } catch (error: any) {
        console.error("Error updating lab test:", error)
        if (error.code === "P2025") {
            return NextResponse.json({ error: "Lab test not found" }, { status: 404 })
        }
        return NextResponse.json({ error: "Failed to update lab test" }, { status: 500 })
    }
})

// GET /api/laboratory/tests/[id]
export const GET = withLicense('laboratory', async (request: NextRequest, { params }: { params: { id: string } }) => {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const test = await db.labTest.findUnique({
            where: {
                id: params.id,
                tenantId: session.user.tenantId,
            },
        })

        if (!test) {
            return NextResponse.json({ error: "Lab test not found" }, { status: 404 })
        }

        return NextResponse.json(test)
    } catch (error) {
        console.error("Error fetching lab test:", error)
        return NextResponse.json({ error: "Failed to fetch lab test" }, { status: 500 })
    }
})
