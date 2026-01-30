import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"
import { withLicense } from "@/lib/middleware/license-validation"

// GET /api/laboratory/packages/[id]
export const GET = withLicense('laboratory', async (
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) => {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { id } = await params

        const db = await getDbClient()

        const labPackage = await db.labPackage.findFirst({
            where: {
                id,
                tenantId: session.user.tenantId
            },
            include: {
                tests: true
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
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) => {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        if (session.user.role !== "admin" && session.user.role !== "super_admin") {
            return NextResponse.json({ error: "Forbidden - Admin access required" }, { status: 403 })
        }

        const { id } = await params
        const body = await request.json()
        const { name, code, description, price, testIds, active } = body

        const db = await getDbClient()

        // Verify ownership
        const existingPackage = await db.labPackage.findFirst({
            where: {
                id,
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
            where: { id },
            data: {
                name,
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
                tests: true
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
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) => {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        if (session.user.role !== "admin" && session.user.role !== "super_admin") {
            return NextResponse.json({ error: "Forbidden - Admin access required" }, { status: 403 })
        }

        const { id } = await params

        const db = await getDbClient()

        const existingPackage = await db.labPackage.findFirst({
            where: {
                id,
                tenantId: session.user.tenantId
            }
        })

        if (!existingPackage) {
            return NextResponse.json({ error: "Package not found" }, { status: 404 })
        }

        // First disconnect all tests from the package
        try {
            await db.labPackage.update({
                where: { id },
                data: {
                    tests: {
                        set: [] // Disconnect all tests
                    }
                }
            })
            console.log("Successfully disconnected tests from package:", id)
        } catch (disconnectError) {
            console.error("Error disconnecting tests:", disconnectError)
            return NextResponse.json({ 
                error: "Failed to disconnect tests from package",
                details: disconnectError instanceof Error ? disconnectError.message : String(disconnectError)
            }, { status: 500 })
        }

        // Then delete the package
        try {
            await db.labPackage.delete({
                where: { id }
            })
            console.log("Successfully deleted package:", id)
        } catch (deleteError) {
            console.error("Error deleting package:", deleteError)
            return NextResponse.json({ 
                error: "Failed to delete package after disconnecting tests",
                details: deleteError instanceof Error ? deleteError.message : String(deleteError)
            }, { status: 500 })
        }

        return NextResponse.json({ success: true })

    } catch (error) {
        console.error("Error deleting lab package:", error)
        return NextResponse.json({ 
            error: "Failed to delete lab package",
            details: error instanceof Error ? error.message : String(error)
        }, { status: 500 })
    }
})
