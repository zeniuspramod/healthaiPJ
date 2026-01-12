import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"
import { medicalRecordSchema } from "@/lib/validations/medical-record"

export async function GET(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { id } = await params
        const prisma = await getDbClient()

        const record = await prisma.medicalRecord.findFirst({
            where: {
                id,
                tenantId: session.user.tenantId,
            },
            include: {
                patient: {
                    select: {
                        id: true,
                        mrn: true,
                        firstName: true,
                        lastName: true,
                        dateOfBirth: true,
                        gender: true,
                        bloodType: true,
                        allergies: true,
                    },
                },
                doctor: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                    },
                },
                attachments: true,
                prescriptions: true,
            },
        })

        if (!record) {
            return new NextResponse("Record not found", { status: 404 })
        }

        return NextResponse.json(record)
    } catch (error) {
        console.error("[RECORD_GET]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

export async function PUT(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { id } = await params
        const body = await req.json()

        // Validate request body
        const result = medicalRecordSchema.safeParse(body)
        if (!result.success) {
            return NextResponse.json(
                { error: "Validation failed", details: result.error.flatten() },
                { status: 400 }
            )
        }

        const {
            patientId,
            visitDate,
            chiefComplaint,
            diagnosis,
            treatment,
            notes,
            symptoms,
            vitals,
            prescriptions,
        } = result.data

        const prisma = await getDbClient()

        // Verify the record exists and belongs to the tenant
        const existingRecord = await prisma.medicalRecord.findFirst({
            where: {
                id,
                tenantId: session.user.tenantId,
            },
        })

        if (!existingRecord) {
            return new NextResponse("Record not found", { status: 404 })
        }

        const record = await prisma.medicalRecord.update({
            where: {
                id,
            },
            data: {
                patientId,
                visitDate: new Date(visitDate),
                chiefComplaint,
                diagnosis,
                treatment,
                notes: notes || "",
                symptoms: symptoms || [],
                // Vitals
                temperature: vitals?.temperature || null,
                bloodPressure: vitals?.bloodPressure || null,
                heartRate: vitals?.heartRate || null,
                respiratoryRate: vitals?.respiratoryRate || null,
                oxygenSaturation: vitals?.oxygenSaturation || null,
                weight: vitals?.weight || null,
                height: vitals?.height || null,
                // Update prescriptions: delete existing and create new ones
                prescriptions: {
                    deleteMany: {},
                    create: prescriptions?.map((p) => ({
                        medication: p.medication,
                        dosage: p.dosage,
                        frequency: p.frequency,
                        duration: p.duration,
                        instructions: p.instructions || "",
                    })) || [],
                },
            },
            include: {
                prescriptions: true,
            },
        })

        return NextResponse.json(record)
    } catch (error) {
        console.error("[RECORD_PUT]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { id } = await params
        const prisma = await getDbClient()

        // Verify the record exists and belongs to the tenant
        const existingRecord = await prisma.medicalRecord.findFirst({
            where: {
                id,
                tenantId: session.user.tenantId,
            },
        })

        if (!existingRecord) {
            return new NextResponse("Record not found", { status: 404 })
        }

        await prisma.medicalRecord.delete({
            where: {
                id,
            },
        })

        return new NextResponse(null, { status: 204 })
    } catch (error) {
        console.error("[RECORD_DELETE]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}