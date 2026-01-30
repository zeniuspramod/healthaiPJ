import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"
import { BedAllocationService } from "@/lib/services/bed-allocation-service"
import { withLicense } from "@/lib/middleware/license-validation"

export const GET = withLicense('inpatient', async (req: Request) => {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const tenantId = session.user.tenantId
        const userRole = session.user.role
        const userId = session.user.id
        const prisma = await getDbClient()

        const { searchParams } = new URL(req.url)
        const status = searchParams.get("status")
        const wardId = searchParams.get("wardId")

        const where: any = {
            tenantId: tenantId,
        }

        if (status && status !== "all") {
            where.status = status
        }

        // IMPORTANT: If user is a doctor, automatically filter to show only their admissions
        if (userRole === "doctor") {
            where.doctorId = userId
        }

        const admissions = await prisma.admission.findMany({
            where,
            include: {
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        mrn: true,
                        dateOfBirth: true,
                        gender: true,
                        phone: true,
                        bloodType: true,
                    },
                },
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
            orderBy: {
                admissionDate: "desc",
            },
        })

        // Filter by ward if specified
        let filteredAdmissions = admissions
        if (wardId && wardId !== "all") {
            filteredAdmissions = admissions.filter(
                (admission) => admission.bedAssignments[0]?.bed?.wardId === wardId
            )
        }

        return NextResponse.json({ admissions: filteredAdmissions })
    } catch (error) {
        console.error("[ADMISSIONS_GET]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
})

export const POST = withLicense('inpatient', async (req: Request) => {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const tenantId = session.user.tenantId
        const prisma = await getDbClient()

        const body = await req.json()
        const {
            patientId,
            doctorId,
            admissionDate,
            admissionType,
            diagnosis,
            treatmentPlan,
            notes,
            symptoms,
            estimatedDischargeDate,
            bedId,
            wardType,
            requiresIsolation,
            patientTags,
        } = body

        if (!patientId || !doctorId || !admissionDate || !admissionType || !diagnosis) {
            return new NextResponse("Missing required fields", { status: 400 })
        }

        // Validate admission type
        const validAdmissionTypes = ["emergency", "planned", "transfer"]
        if (!validAdmissionTypes.includes(admissionType)) {
            return new NextResponse("Invalid admission type", { status: 400 })
        }

        // Check for existing active admission
        const existingAdmission = await prisma.admission.findFirst({
            where: {
                patientId,
                tenantId: tenantId,
                status: {
                    not: "discharged",
                },
            },
        })

        if (existingAdmission) {
            return new NextResponse("Patient already has an active admission", { status: 400 })
        }

        const bedAllocationService = new BedAllocationService()

        // Start a transaction to create admission and assign bed
        const result = await prisma.$transaction(async (tx) => {
            const admission = await tx.admission.create({
                data: {
                    tenantId: tenantId,
                    patientId,
                    doctorId,
                    admissionDate: new Date(admissionDate),
                    status: "admitted",
                    admissionType,
                    diagnosis,
                    treatmentPlan: treatmentPlan || "",
                    notes: notes || "",
                    symptoms: symptoms || [],
                    estimatedDischargeDate: estimatedDischargeDate
                        ? new Date(estimatedDischargeDate)
                        : null,
                },
                include: {
                    patient: true,
                },
            })

            let assignedBed = null

            // If bedId is explicitly provided, use it (manual assignment)
            if (bedId) {
                // Check if bed is available
                const bed = await tx.bed.findUnique({
                    where: { 
                        id: bedId,
                        tenantId: tenantId,
                    },
                })

                if (!bed) {
                    throw new Error("Bed not found")
                }

                if (bed.status !== "available") {
                    throw new Error("Bed is not available")
                }

                // Assign the specified bed
                assignedBed = await bedAllocationService.assignBedInTransaction(
                    tx,
                    tenantId,
                    admission.id,
                    bedId
                )
            } else {
                // Automatic bed allocation using AI agent
                const allocationResult = await bedAllocationService.allocateBed({
                    tenantId: tenantId,
                    patientId,
                    admissionId: admission.id,
                    wardType,
                    requiresIsolation,
                    patientTags,
                })

                if (allocationResult.success && allocationResult.bedId) {
                    // Assign the AI-recommended bed
                    assignedBed = await bedAllocationService.assignBedInTransaction(
                        tx,
                        tenantId,
                        admission.id,
                        allocationResult.bedId
                    )
                } else {
                    // Bed allocation failed - throw error to rollback transaction
                    throw new Error(
                        allocationResult.error || "Failed to allocate bed automatically"
                    )
                }
            }

            // Fetch doctor information
            const doctor = await tx.user.findUnique({
                where: { 
                    id: doctorId,
                    tenantId: tenantId,
                },
                select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                },
            })

            // Fetch the assigned bed with ward info
            const bedWithWard = await tx.bed.findUnique({
                where: { 
                    id: assignedBed.id,
                    tenantId: tenantId,
                },
                include: {
                    ward: true,
                },
            })

            return { 
                ...admission, 
                doctor,
                assignedBed: bedWithWard,
            }
        })

        return NextResponse.json(result)
    } catch (error: any) {
        console.error("[ADMISSIONS_POST]", error)
        return new NextResponse(error.message || "Internal Error", { status: 500 })
    }
})


