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
        const { targetBedId, transferReason, transferDate } = body

        if (!targetBedId) {
            return new NextResponse("Target bed is required", { status: 400 })
        }

        // Get admission with current bed assignment
        const admission = await prisma.admission.findUnique({
            where: {
                id: params.id,
                tenantId: session.user.tenantId,
            },
            include: {
                bedAssignments: {
                    where: {
                        releasedDate: null,
                    },
                },
            },
        })

        if (!admission) {
            return new NextResponse("Admission not found", { status: 404 })
        }

        if (admission.status === "discharged") {
            return new NextResponse("Cannot transfer discharged patient", { status: 400 })
        }

        // Transfer patient in transaction
        const result = await prisma.$transaction(async (tx) => {
            // Check if target bed is available
            const targetBed = await tx.bed.findUnique({
                where: { id: targetBedId },
            })

            if (!targetBed) {
                throw new Error("Target bed not found")
            }

            if (targetBed.status !== "available") {
                throw new Error("Target bed is not available")
            }

            // Release current bed if assigned
            if (admission.bedAssignments.length > 0) {
                const currentBedAssignment = admission.bedAssignments[0]
                const currentBed = await tx.bed.findUnique({
                    where: { id: currentBedAssignment.bedId },
                })

                // Update current bed assignment
                await tx.bedAssignment.update({
                    where: { id: currentBedAssignment.id },
                    data: { releasedDate: new Date(transferDate || new Date()) },
                })

                // Update current bed status
                await tx.bed.update({
                    where: { id: currentBedAssignment.bedId },
                    data: { status: "available" },
                })

                // Update current ward occupancy
                if (currentBed) {
                    await tx.ward.update({
                        where: { id: currentBed.wardId },
                        data: { occupiedBeds: { decrement: 1 } },
                    })
                }
            }

            // Create new bed assignment
            await tx.bedAssignment.create({
                data: {
                    tenantId: session.user.tenantId,
                    admissionId: admission.id,
                    bedId: targetBedId,
                    assignedDate: new Date(transferDate || new Date()),
                    notes: transferReason || "Patient transferred",
                },
            })

            // Update target bed status
            await tx.bed.update({
                where: { id: targetBedId },
                data: { status: "occupied" },
            })

            // Update target ward occupancy
            await tx.ward.update({
                where: { id: targetBed.wardId },
                data: { occupiedBeds: { increment: 1 } },
            })

            // Update admission status
            const updatedAdmission = await tx.admission.update({
                where: { id: params.id },
                data: {
                    status: "transferred",
                    notes: admission.notes
                        ? `${admission.notes}\n\nTRANSFER: ${transferReason || "Transferred to another ward"}`
                        : `TRANSFER: ${transferReason || "Transferred to another ward"}`,
                },
                include: {
                    patient: true,
                    bedAssignments: {
                        where: {
                            releasedDate: null,
                        },
                        include: {
                            bed: {
                                include: {
                                    ward: true,
                                },
                            },
                        },
                    },
                },
            })

            return updatedAdmission
        })

        return NextResponse.json(result)
    } catch (error: any) {
        console.error("[ADMISSION_TRANSFER]", error)
        return new NextResponse(error.message || "Internal Error", { status: 500 })
    }
}
