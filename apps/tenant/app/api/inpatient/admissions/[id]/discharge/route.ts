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
        const { dischargeDate, dischargeSummary, dischargeInstructions } = body

        if (!dischargeDate) {
            return new NextResponse("Discharge date is required", { status: 400 })
        }

        // Get admission with bed assignment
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
            return new NextResponse("Patient already discharged", { status: 400 })
        }

        // Discharge patient in transaction
        const result = await prisma.$transaction(async (tx) => {
            // Update admission
            const updatedAdmission = await tx.admission.update({
                where: { id: params.id },
                data: {
                    status: "discharged",
                    dischargeDate: new Date(dischargeDate),
                    notes: admission.notes
                        ? `${admission.notes}\n\nDISCHARGE SUMMARY:\n${dischargeSummary || ""}\n\nDISCHARGE INSTRUCTIONS:\n${dischargeInstructions || ""}`
                        : `DISCHARGE SUMMARY:\n${dischargeSummary || ""}\n\nDISCHARGE INSTRUCTIONS:\n${dischargeInstructions || ""}`,
                },
            })

            // Release bed if assigned
            if (admission.bedAssignments.length > 0) {
                const bedAssignment = admission.bedAssignments[0]

                // Update bed assignment
                await tx.bedAssignment.update({
                    where: { id: bedAssignment.id },
                    data: { releasedDate: new Date(dischargeDate) },
                })

                // Update bed status
                await tx.bed.update({
                    where: { id: bedAssignment.bedId },
                    data: { status: "available" },
                })

                // Get bed to find ward
                const bed = await tx.bed.findUnique({
                    where: { id: bedAssignment.bedId },
                })

                if (bed) {
                    // Update ward occupancy
                    await tx.ward.update({
                        where: { id: bed.wardId },
                        data: { occupiedBeds: { decrement: 1 } },
                    })
                }
            }

            return updatedAdmission
        })

        return NextResponse.json(result)
    } catch (error) {
        console.error("[ADMISSION_DISCHARGE]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
