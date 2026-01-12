import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

export async function POST(req: Request) {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const body = await req.json()
        const { visitId, patientId, medications, notes } = body

        if (!visitId || !patientId || !medications || !medications.length) {
            return new NextResponse("Missing required fields", { status: 400 })
        }

        const prisma = await getDbClient()

        const prescriptionOrder = await prisma.prescriptionOrder.create({
            data: {
                tenantId: session.user.tenantId,
                patientId,
                doctorId: session.user.id,
                prescriptionDate: new Date(),
                status: "pending",
                notes,
                medications: {
                    create: medications.map((med: any) => ({
                        medicationId: med.medicationId,
                        medicationName: med.medicationName,
                        dosage: med.dosage,
                        frequency: med.frequency,
                        duration: med.duration,
                        quantity: med.quantity ? parseInt(med.quantity) : 1,
                        instructions: med.instructions || "",
                    }))
                }
            },
            include: {
                medications: true,
            }
        })

        return NextResponse.json(prescriptionOrder)
    } catch (error) {
        console.error("[PRESCRIPTION_POST]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}