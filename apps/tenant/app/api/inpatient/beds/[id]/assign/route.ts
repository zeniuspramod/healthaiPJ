import { NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/db"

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

        const body = await req.json()
        const { admissionId, notes } = body

        if (!admissionId) {
            return new NextResponse("Admission ID is required", { status: 400 })
        }

        // Check if bed is available
        const bed = await prisma.bed.findUnique({
            where: {
                id: params.id,
                tenantId: session.user.tenantId,
            },
        })

        if (!bed) {
            return new NextResponse("Bed not found", { status: 404 })
        }

        if (bed.status !== "available") {
            return new NextResponse("Bed is not available", { status: 400 })
        }

        // Assign bed in transaction
        const result = await prisma.$transaction(async (tx) => {
            // Create bed assignment
            const assignment = await tx.bedAssignment.create({
                data: {
                    tenantId: session.user.tenantId,
                    admissionId,
                    bedId: params.id,
                    assignedDate: new Date(),
                    notes: notes || "",
                },
            })

            // Update bed status
            await tx.bed.update({
                where: { id: params.id },
                data: { status: "occupied" },
            })

            // Update ward occupancy
            await tx.ward.update({
                where: { id: bed.wardId },
                data: { occupiedBeds: { increment: 1 } },
            })

            return assignment
        })

        return NextResponse.json(result)
    } catch (error) {
        console.error("[BED_ASSIGN]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
