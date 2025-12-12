import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/db"
import { auth } from "@/auth"

export async function POST(req: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const body = await req.json()
        const { patientId, medicationName, dosage, frequency, instructions, duration, quantity } = body

        if (!patientId || !medicationName || !dosage || !frequency || !instructions) {
            return new NextResponse("Missing required fields", { status: 400 })
        }

        // Create prescription order with medication
        const prescriptionOrder = await prisma.prescriptionOrder.create({
            data: {
                tenantId: session.user.tenantId,
                patientId,
                doctorId: session.user.id,
                prescriptionDate: new Date(),
                status: "active",
                medications: {
                    create: {
                        medicationName,
                        dosage,
                        frequency,
                        instructions,
                        duration,
                        quantity
                    }
                }
            },
            include: {
                medications: true
            }
        })

        return NextResponse.json(prescriptionOrder)
    } catch (error) {
        console.error("[PRESCRIPTIONS_POST]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
