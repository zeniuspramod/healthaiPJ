import { NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/db"
import { withLicense } from "@/lib/middleware/license-validation"

export const GET = withLicense('inpatient', async (
    req: Request,
    props: { params: Promise<{ id: string }> }
) => {
    const params = await props.params;
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const admission = await prisma.admission.findUnique({
            where: {
                id: params.id,
                tenantId: session.user.tenantId,
            },
            include: {
                patient: true,
                statusHistory: {
                    orderBy: {
                        changedAt: "desc",
                    },
                },
                bedAssignments: {
                    include: {
                        bed: {
                            include: {
                                ward: true,
                            },
                        },
                    },
                    orderBy: {
                        assignedDate: "desc",
                    },
                },
            },
        }) as any

        if (!admission) {
            return new NextResponse("Admission not found", { status: 404 })
        }

        // Fetch doctor information
        // Fetch doctor information
        const doctor = await prisma.user.findUnique({
            where: { id: admission.doctorId },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                role: true,
                email: true,
                phone: true,
            },
        })

        // Build activity timeline from bed assignments and status changes
        const timeline: any[] = []

        // Add bed assignment and transfer events
        admission.bedAssignments.forEach((assignment: any) => {
            // 1. Assignment event (always happens)
            timeline.push({
                type: 'bed_assignment',
                date: assignment.assignedDate,
                description: `Assigned to ${assignment.bed.ward.name} - ${assignment.bed.bedNumber}`,
                ward: assignment.bed.ward.name,
                bed: assignment.bed.bedNumber,
                assignedDate: assignment.assignedDate,
                releasedDate: assignment.releasedDate,
                notes: assignment.notes,
            })

            // 2. Transfer/Release event (if released and not discharged at the same time)
            if (assignment.releasedDate) {
                const isDischarge = admission.dischargeDate &&
                    new Date(assignment.releasedDate).getTime() === new Date(admission.dischargeDate).getTime()

                if (!isDischarge) {
                    timeline.push({
                        type: 'bed_transfer',
                        date: assignment.releasedDate,
                        description: `Transferred from ${assignment.bed.ward.name} - ${assignment.bed.bedNumber}`,
                        ward: assignment.bed.ward.name,
                        bed: assignment.bed.bedNumber,
                        assignedDate: assignment.assignedDate,
                        releasedDate: assignment.releasedDate,
                        notes: assignment.notes,
                    })
                }
            }
        })

        // Add status history events
        if (admission.statusHistory) {
            const statusEvents = await Promise.all(admission.statusHistory.map(async (history: any) => {
                const user = await prisma.user.findUnique({
                    where: { id: history.changedBy },
                    select: { firstName: true, lastName: true }
                })

                return {
                    type: 'status_change',
                    date: history.changedAt,
                    description: `Status updated to ${history.status}`,
                    status: history.status,
                    notes: history.notes,
                    changedBy: user ? `${user.firstName} ${user.lastName}` : 'Unknown'
                }
            }))
            timeline.push(...statusEvents)
        }

        // Add admission event
        timeline.push({
            type: 'admission',
            date: admission.admissionDate,
            description: `Patient admitted (${admission.admissionType})`,
            admissionType: admission.admissionType,
            diagnosis: admission.diagnosis,
        })

        // Add discharge event if applicable
        if (admission.dischargeDate) {
            timeline.push({
                type: 'discharge',
                date: admission.dischargeDate,
                description: 'Patient discharged',
            })
        }

        // Sort timeline by date descending with type priority for identical timestamps
        timeline.sort((a: any, b: any) => {
            const dateA = new Date(a.date).getTime()
            const dateB = new Date(b.date).getTime()

            if (dateA !== dateB) {
                return dateB - dateA
            }

            // Priority for same-time events (Higher number = appears first/newer)
            const typePriority: { [key: string]: number } = {
                'discharge': 4,
                'bed_assignment': 3,
                'status_change': 2,
                'bed_transfer': 1,
                'admission': 0
            }

            return (typePriority[b.type] || 0) - (typePriority[a.type] || 0)
        })

        return NextResponse.json({
            ...admission,
            doctor,
            timeline
        })
    } catch (error) {
        console.error("[ADMISSION_GET]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
})

export const PATCH = withLicense('inpatient', async (
    req: Request,
    props: { params: Promise<{ id: string }> }
) => {
    const params = await props.params;
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const body = await req.json()
        const {
            status,
            diagnosis,
            treatmentPlan,
            notes,
            symptoms,
            estimatedDischargeDate,
        } = body

        const result = await prisma.$transaction(async (tx) => {
            const admission = await tx.admission.update({
                where: {
                    id: params.id,
                    tenantId: session.user.tenantId,
                },
                data: {
                    ...(status && { status }),
                    ...(diagnosis && { diagnosis }),
                    ...(treatmentPlan && { treatmentPlan }),
                    ...(notes !== undefined && { notes }),
                    ...(symptoms && { symptoms }),
                    ...(estimatedDischargeDate && {
                        estimatedDischargeDate: new Date(estimatedDischargeDate),
                    }),
                    updatedAt: new Date(),
                },
                include: {
                    patient: true,
                },
            })

            if (status) {
                await tx.admissionStatusHistory.create({
                    data: {
                        tenantId: session.user.tenantId,
                        admissionId: admission.id,
                        status: status,
                        notes: notes, // Optional: capture notes as reason for status change if provided
                        changedBy: session.user.id,
                    },
                })
            }

            return admission
        })

        return NextResponse.json(result)
    } catch (error) {
        console.error("[ADMISSION_PATCH]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
})

export const DELETE = withLicense('inpatient', async (
    req: Request,
    props: { params: Promise<{ id: string }> }
) => {
    const params = await props.params;
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        // Check if admission exists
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
        }) as any

        if (!admission) {
            return new NextResponse("Admission not found", { status: 404 })
        }

        // Release bed if assigned
        if (admission.bedAssignments.length > 0) {
            const bedAssignment = admission.bedAssignments[0]

            await prisma.$transaction(async (tx) => {
                // Release bed assignment
                await tx.bedAssignment.update({
                    where: { id: bedAssignment.id },
                    data: { releasedDate: new Date() },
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
            })
        }

        // Delete admission
        await prisma.admission.delete({
            where: { id: params.id },
        })

        return new NextResponse(null, { status: 204 })
    } catch (error) {
        console.error("[ADMISSION_DELETE]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
})
