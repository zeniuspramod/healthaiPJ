import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { db } from "@/lib/db"

export async function GET(req: Request) {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { searchParams } = new URL(req.url)
        const patientId = searchParams.get("patientId")

        if (!patientId) {
            return new NextResponse("Patient ID is required", { status: 400 })
        }

        const records = await db.medicalRecord.findMany({
            where: {
                tenantId: session.user.tenantId,
                patientId,
            },
            include: {
                doctor: {
                    select: {
                        firstName: true,
                        lastName: true,
                    },
                },
                attachments: true,
                prescriptions: true,
            },
            orderBy: {
                visitDate: "desc",
            },
        })

        return NextResponse.json(records)
    } catch (error) {
        console.error("[RECORDS_GET]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

export async function POST(req: Request) {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const body = await req.json()
        const {
            patientId,
            doctorId,
            visitDate,
            chiefComplaint,
            diagnosis,
            treatment,
            notes,
            vitals,
        } = body

        if (!patientId || !doctorId || !visitDate) {
            return new NextResponse("Missing required fields", { status: 400 })
        }

        const record = await db.medicalRecord.create({
            data: {
                tenantId: session.user.tenantId,
                patientId,
                doctorId,
                visitDate: new Date(visitDate),
                chiefComplaint,
                diagnosis,
                treatment,
                notes,
                // Vitals
                temperature: vitals?.temperature ? parseFloat(vitals.temperature) : null,
                bloodPressure: vitals?.bloodPressure,
                heartRate: vitals?.heartRate ? parseInt(vitals.heartRate) : null,
                respiratoryRate: vitals?.respiratoryRate ? parseInt(vitals.respiratoryRate) : null,
                oxygenSaturation: vitals?.oxygenSaturation ? parseFloat(vitals.oxygenSaturation) : null,
                weight: vitals?.weight ? parseFloat(vitals.weight) : null,
                height: vitals?.height ? parseFloat(vitals.height) : null,
            },
        })

        return NextResponse.json(record)
    } catch (error) {
        console.error("[RECORDS_POST]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
