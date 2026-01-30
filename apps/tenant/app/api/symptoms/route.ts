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
        const { patientId, symptom, severity, duration, triggers, notes, onset } = body

        if (!patientId || !symptom || severity === undefined) {
            return new NextResponse("Missing required fields", { status: 400 })
        }

        // Validate severity is between 1-10
        if (severity < 1 || severity > 10) {
            return new NextResponse("Severity must be between 1 and 10", { status: 400 })
        }

        const db = await getDbClient();

        const symptomLog = await db.symptomLog.create({
            data: {
                tenantId: session.user.tenantId,
                patientId,
                symptom,
                severity,
                duration,
                triggers,
                notes,
                onset: onset ? new Date(onset) : new Date(),
                status: "active"
            }
        })

        return NextResponse.json(symptomLog)
    } catch (error) {
        console.error("[SYMPTOMS_POST]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

export async function PUT(req: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { searchParams } = new URL(req.url)
        const id = searchParams.get("id")

        if (!id) {
            return new NextResponse("Symptom ID required", { status: 400 })
        }

        const body = await req.json()
        const { symptom, severity, duration, triggers, notes } = body

        if (!symptom || severity === undefined) {
            return new NextResponse("Missing required fields", { status: 400 })
        }

        if (severity < 1 || severity > 10) {
            return new NextResponse("Severity must be between 1 and 10", { status: 400 })
        }

        const db = await getDbClient();

        const updatedSymptom = await db.symptomLog.update({
            where: { id },
            data: {
                symptom,
                severity,
                duration,
                triggers,
                notes
            }
        })

        return NextResponse.json(updatedSymptom)
    } catch (error) {
        console.error("[SYMPTOMS_PUT]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

export async function DELETE(req: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { searchParams } = new URL(req.url)
        const id = searchParams.get("id")

        if (!id) {
            return new NextResponse("Symptom ID required", { status: 400 })
        }

        const db = await getDbClient();

        await db.symptomLog.delete({
            where: { id }
        })

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error("[SYMPTOMS_DELETE]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
