import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"
import { withLicense } from "@/lib/middleware/license-validation"

export const GET = withLicense('inpatient', async (
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) => {
    try {
        const { id } = await params
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const tenantId = session.user.tenantId
        const prisma = await getDbClient(tenantId)

        const ward = await prisma.ward.findUnique({
            where: {
                id: id,
                tenantId: tenantId,
            },
            include: {
                beds: {
                    orderBy: {
                        bedNumber: "asc",
                    },
                },
            },
        })

        if (!ward) {
            return new NextResponse("Ward not found", { status: 404 })
        }

        // Verify tenant ownership
        if (ward.tenantId !== session.user.tenantId) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const wardWithOccupancy = {
            ...ward,
            occupiedBeds: ward.beds.filter(bed => bed.status === "occupied").length,
        }

        return NextResponse.json(wardWithOccupancy)
    } catch (error) {
        console.error("[WARD_GET]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
})

export const PATCH = withLicense('inpatient', async (
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) => {
    try {
        const { id } = await params
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const tenantId = session.user.tenantId
        const prisma = await getDbClient(tenantId)

        const body = await req.json()
        const { name, type, floor, capacity, nurseInCharge, phone } = body

        // Check if ward exists
        const existingWard = await prisma.ward.findUnique({
            where: {
                id: id,
                tenantId: tenantId,
            },
        })

        if (!existingWard) {
            return new NextResponse("Ward not found", { status: 404 })
        }

        // Verify tenant ownership
        if (existingWard.tenantId !== session.user.tenantId) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        // Check for duplicate ward name (excluding current ward)
        if (name && name !== existingWard.name) {
            const duplicateWard = await prisma.ward.findFirst({
                where: {
                    tenantId: tenantId,
                    name: name,
                    id: {
                        not: id,
                    },
                },
            })

            if (duplicateWard) {
                return new NextResponse("Ward name already exists", { status: 409 })
            }
        }

        const ward = await prisma.ward.update({
            where: {
                id: id,
                tenantId: tenantId,
            },
            data: {
                ...(name && { name }),
                ...(type && { type }),
                ...(floor !== undefined && { floor: parseInt(floor) }),
                ...(capacity !== undefined && { capacity: parseInt(capacity) }),
                ...(nurseInCharge && { nurseInCharge }),
                ...(phone && { phone }),
            },
            include: {
                beds: {
                    orderBy: {
                        bedNumber: "asc",
                    },
                },
            },
        })

        // Return ward with occupiedBeds count for UI consistency
        const wardWithOccupancy = {
            ...ward,
            occupiedBeds: ward.beds.filter(bed => bed.status === "occupied").length,
        }

        return NextResponse.json(wardWithOccupancy)
    } catch (error) {
        console.error("[WARD_PATCH]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
})

export const DELETE = withLicense('inpatient', async (
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) => {
    try {
        const { id } = await params
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const tenantId = session.user.tenantId
        const prisma = await getDbClient(tenantId)

        // Check if ward has occupied beds
        const ward = await prisma.ward.findUnique({
            where: {
                id: id,
                tenantId: tenantId,
            },
            include: {
                beds: true,
            },
        })

        if (!ward) {
            return new NextResponse("Ward not found", { status: 404 })
        }

        // Verify tenant ownership
        if (ward.tenantId !== session.user.tenantId) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        // Check if any beds are occupied
        const occupiedBeds = ward.beds.filter(bed => bed.status === "occupied")
        if (occupiedBeds.length > 0) {
            return new NextResponse("Cannot delete ward with occupied beds", { status: 400 })
        }

        // Delete ward (beds will be cascade deleted based on schema)
        await prisma.ward.delete({
            where: { 
                id: id,
                tenantId: tenantId,
            },
        })

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error("[WARD_DELETE]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
})
