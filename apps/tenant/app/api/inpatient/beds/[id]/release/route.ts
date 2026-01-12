import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

export async function POST(
    req: Request,
    props: { params: Promise<{ id: string }> }
) {
    const params = await props.params;
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const tenantId = session.user.tenantId
        const prisma = await getDbClient(tenantId)

        // Get bed with current assignment
        const bed = await prisma.bed.findUnique({
            where: {
                id: params.id,
                tenantId: tenantId,
            },
            include: {
                assignments: {
                    where: {
                        releasedDate: null,
                    },
                },
            },
        })

        if (!bed) {
            return new NextResponse("Bed not found", { status: 404 })
        }

        if (bed.status !== "occupied" || bed.assignments.length === 0) {
            return new NextResponse("Bed is not currently occupied", { status: 400 })
        }

        // Release bed in transaction
        const result = await prisma.$transaction(async (tx) => {
            const assignment = bed.assignments[0]

            // Update bed assignment
            await tx.bedAssignment.update({
                where: { 
                    id: assignment.id,
                    tenantId: tenantId,
                },
                data: { releasedDate: new Date() },
            })

            // Update bed status
            await tx.bed.update({
                where: { 
                    id: params.id,
                    tenantId: tenantId,
                },
                data: { status: "available" },
            })

            // Update ward occupancy
            await tx.ward.update({
                where: { 
                    id: bed.wardId,
                    tenantId: tenantId,
                },
                data: { occupiedBeds: { decrement: 1 } },
            })

            return { success: true }
        })

        return NextResponse.json(result)
    } catch (error) {
        console.error("[BED_RELEASE]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
