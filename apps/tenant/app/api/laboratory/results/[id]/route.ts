import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

// GET /api/laboratory/results/[id] - Get specific lab result
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const db = await getDbClient()

        const result = await db.labResult.findUnique({
            where: { id },
            include: {
                labOrder: {
                    include: {
                        patient: {
                            select: {
                                id: true,
                                firstName: true,
                                lastName: true,
                                mrn: true,
                                dateOfBirth: true,
                                gender: true,
                            },
                        },
                        doctor: {
                            select: {
                                id: true,
                                firstName: true,
                                lastName: true,
                            },
                        },
                    },
                },
                resultItems: true,
            },
        })

        if (!result) {
            return NextResponse.json({ error: "Lab result not found" }, { status: 404 })
        }

        // Verify tenant access
        if (result.tenantId !== session.user.tenantId) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        return NextResponse.json(result)
    } catch (error) {
        console.error("Error fetching lab result:", error)
        return NextResponse.json({ error: "Failed to fetch lab result" }, { status: 500 })
    }
}

// PATCH /api/laboratory/results/[id] - Update/review lab result
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()
        const { status, interpretation, reviewed } = body

        const db = await getDbClient()

        // Verify result exists and belongs to tenant
        const existingResult = await db.labResult.findUnique({
            where: { id },
        })

        if (!existingResult) {
            return NextResponse.json({ error: "Lab result not found" }, { status: 404 })
        }

        if (existingResult.tenantId !== session.user.tenantId) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        const updateData: any = {}

        if (status) {
            updateData.status = status
        }

        if (interpretation) {
            updateData.interpretation = interpretation
        }

        if (reviewed) {
            updateData.reviewedBy = session.user.name
            updateData.reviewedDate = new Date()
        }

        const result = await db.labResult.update({
            where: { id },
            data: updateData,
            include: {
                resultItems: true,
                labOrder: {
                    include: {
                        patient: {
                            select: {
                                id: true,
                                firstName: true,
                                lastName: true,
                                mrn: true,
                            },
                        },
                    },
                },
            },
        })

        return NextResponse.json(result)
    } catch (error) {
        console.error("Error updating lab result:", error)
        return NextResponse.json({ error: "Failed to update lab result" }, { status: 500 })
    }
}
