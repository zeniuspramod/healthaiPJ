import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { db } from "@/lib/db"
import { withLicense } from "@/lib/middleware/license-validation"

// GET /api/laboratory/packages/[id]
export const GET = withLicense('laboratory', async (
    request: NextRequest,
    { params }: { params: { id: string } }
) => {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const labPackage = await db.labPackage.findFirst({
            where: {
                id: params.id,
                tenantId: session.user.tenantId
            },
            include: {
                tests: {
                    include: {
                        labTest: true
                    }
                }
            }
        })

        if (!labPackage) {
            return NextResponse.json({ error: "Package not found" }, { status: 404 })
        }

        return NextResponse.json(labPackage)

    } catch (error) {
        console.error("Error fetching lab package:", error)
        return NextResponse.json({ error: "Failed to fetch lab package" }, { status: 500 })
    }
})

// PUT /api/laboratory/packages/[id]
export const PUT = withLicense('laboratory', async (
    request: NextRequest,
    { params }: { params: { id: string } }
) => {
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

        // Verify ownership
        const existingPackage = await db.labPackage.findFirst({
            where: {
                id: params.id,
                tenantId: session.user.tenantId
            }
        })

        if (!existingPackage) {
            return NextResponse.json({ error: "Package not found" }, { status: 404 })
        }

        // Calculate new total duration
        let totalDuration = existingPackage.durationMinutes
        if (testIds) {
            const selectedTests = await db.labTest.findMany({
                where: {
                    id: { in: testIds },
                    tenantId: session.user.tenantId
                },
                select: { durationMinutes: true }
            })
            totalDuration = selectedTests.reduce((sum, test) => sum + test.durationMinutes, 0)
        }

        // Update package
        const updatedPackage = await db.labPackage.update({
            where: { id: params.id },
            data: {
                name,
                code,
                description,
                price: price !== undefined ? parseFloat(price) : undefined,
                durationMinutes: totalDuration,
                isActive: active,
                ...(testIds ? {
                    tests: {
                        set: [], // Clear existing
                        connect: testIds.map((id: string) => ({ id })) // Connect new
                    }
                } : {})
            },
            include: {
                tests: {
                    include: {
                        labTest: true
                    }
                }
            }
        })

        return NextResponse.json(updatedPackage)

    } catch (error: any) {
        console.error("Error updating lab package:", error)
        if (error.code === 'P2002') {
            return NextResponse.json({ error: "A package with this code already exists" }, { status: 409 })
        }
        return NextResponse.json({ error: "Failed to update lab package" }, { status: 500 })
    }
})

// DELETE /api/laboratory/packages/[id]
export const DELETE = withLicense('laboratory', async (
    request: NextRequest,
    { params }: { params: { id: string } }
) => {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        if (session.user.role !== "admin" && session.user.role !== "super_admin") {
            return NextResponse.json({ error: "Forbidden - Admin access required" }, { status: 403 })
        }

        const existingPackage = await db.labPackage.findFirst({
            where: {
                id: params.id,
                tenantId: session.user.tenantId
            }
        })

        if (!existingPackage) {
            return NextResponse.json({ error: "Package not found" }, { status: 404 })
        }

        await db.labPackage.delete({
            where: { id: params.id }
        })

        return NextResponse.json({ success: true })

    } catch (error) {
        console.error("Error deleting lab package:", error)
        return NextResponse.json({ error: "Failed to delete lab package" }, { status: 500 })
    }
})
