import { NextRequest, NextResponse } from "next/server"
import { getDbClient } from "@/lib/db-client"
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

        const db = await getDbClient();

        // Create prescription order
        const prescriptionOrder = await db.prescriptionOrder.create({
            data: {
                tenantId: session.user.tenantId,
                patientId,
                doctorId: session.user.id,
                prescribedDate: new Date(),
                status: "active",
                medicationName,
                medicationCode: `RX-${Date.now()}`, // Auto-generate code
                dosage,
                frequency,
                instructions,
                duration,
                quantity: parseInt(quantity),
            },
        })

        return NextResponse.json(prescriptionOrder)
    } catch (error) {
        console.error("[PRESCRIPTIONS_POST]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
