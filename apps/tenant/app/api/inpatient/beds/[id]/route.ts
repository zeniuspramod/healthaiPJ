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

        const bed = await prisma.bed.findUnique({
            where: {
                id: id,
            },
            include: {
                ward: true,
                assignments: {
                    where: {
                        releasedDate: null,
                    },
                    include: {
                        admission: {
                            include: {
                                patient: true,
                            },
                        },
                    },
                },
            },
        })

        if (!bed) {
            return new NextResponse("Bed not found", { status: 404 })
        }

        // Verify tenant ownership
        if (bed.tenantId !== session.user.tenantId) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        return NextResponse.json(bed)
    } catch (error) {
        console.error("[BED_GET]", error)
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

        const body = await req.json()
        const { bedNumber, status, dailyRate, features, isIsolation, cleaningStartedAt, cleaningAssignedTo } = body

        // Get existing bed
        const existingBed = await prisma.bed.findUnique({
            where: {
                id: id,
            },
        })

        if (!existingBed) {
            return new NextResponse("Bed not found", { status: 404 })
        }

        // Verify tenant ownership
        if (existingBed.tenantId !== session.user.tenantId) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        // Check for duplicate bed number in the same ward
        if (bedNumber && bedNumber !== existingBed.bedNumber) {
            const duplicateBed = await prisma.bed.findFirst({
                where: {
                    wardId: existingBed.wardId,
                    bedNumber: bedNumber,
                    id: {
                        not: id,
                    },
                },
            })

            if (duplicateBed) {
                return new NextResponse("Bed number already exists in this ward", { status: 409 })
            }
        }

        const bed = await prisma.bed.update({
            where: {
                id: id,
            },
            data: {
                ...(bedNumber && { bedNumber }),
                ...(status && { status }),
                ...(dailyRate !== undefined && { dailyRate: parseFloat(dailyRate) }),
                ...(features && { features }),
                ...(isIsolation !== undefined && { isIsolation }),
                ...(cleaningStartedAt !== undefined && { cleaningStartedAt: cleaningStartedAt ? new Date(cleaningStartedAt) : null }),
                ...(cleaningAssignedTo !== undefined && { cleaningAssignedTo }),
            },
            include: {
                ward: true,
            },
        })

        return NextResponse.json(bed)
    } catch (error) {
        console.error("[BED_PATCH]", error)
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

        const bed = await prisma.bed.findUnique({
            where: {
                id: id,
            },
        })

        if (!bed) {
            return new NextResponse("Bed not found", { status: 404 })
        }

        // Verify tenant ownership
        if (bed.tenantId !== session.user.tenantId) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        if (bed.status === "occupied") {
            return new NextResponse("Cannot delete occupied bed", { status: 400 })
        }

        await prisma.bed.delete({
            where: { id: id },
        })

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error("[BED_DELETE] Error details:", {
            message: error?.message,
            stack: error?.stack,
            name: error?.name,
            code: error?.code,
        })
        return new NextResponse(error?.message || "Internal Error", { status: 500 })
    }
})
