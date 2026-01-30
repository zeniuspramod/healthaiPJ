import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

export async function GET(req: Request) {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { searchParams } = new URL(req.url)
        const status = searchParams.get("status") || "waiting"

        const db = await getDbClient();
        const queue = await db.triageAssessment.findMany({
            where: {
                patient: {
                    tenantId: session.user.tenantId,
                },
                status: status,
            },
            include: {
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        mrn: true,
                        dateOfBirth: true,
                        gender: true,
                    },
                },
            },
            orderBy: [
                { priority: "asc" }, // critical, high, low, medium (alphabetical, roughly correct)
                { arrivalTime: "asc" },
            ],
        })

        return NextResponse.json(queue)
    } catch (error) {
        console.error("[TRIAGE_GET]", error)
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
        console.log("[TRIAGE_POST] Received body:", body)
        const {
            patientId,
            chiefComplaint,
            triageLevel,
            temperature,
            bloodPressure,
            heartRate,
            respiratoryRate,
            oxygenSaturation,
            painLevel,
            consciousLevel,
            notes,
        } = body

        console.log("[TRIAGE_POST] Validation:", { patientId, chiefComplaint, triageLevel, painLevel, consciousLevel })


        if (!patientId || !chiefComplaint || !triageLevel || !painLevel || !consciousLevel) {
            return new NextResponse("Missing required fields", { status: 400 })
        }

        const db = await getDbClient();
        const assessment = await db.triageAssessment.create({
            data: {
                // tenantId is not on the model, it is inferred from patient
                patientId,
                chiefComplaint,
                priority: getPriorityFromLevel(parseInt(triageLevel)),
                status: "waiting",
                arrivalTime: new Date(),

                painLevel: parseInt(painLevel),
                consciousLevel,
                triageNurse: session.user.name || "System",

                // Pack vital signs into JSON
                vitalSigns: {
                    temperature: temperature ? parseFloat(temperature) : null,
                    bloodPressure,
                    heartRate: heartRate ? parseInt(heartRate) : null,
                    respiratoryRate: respiratoryRate ? parseInt(respiratoryRate) : null,
                    oxygenSaturation: oxygenSaturation ? parseFloat(oxygenSaturation) : null,
                },

                notes,
            },
        })

        return NextResponse.json(assessment)
    } catch (error) {
        console.error("[TRIAGE_POST]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

function getPriorityFromLevel(level: number): string {
    switch (level) {
        case 1: return "critical"
        case 2: return "high"
        case 3: return "medium"
        case 4: return "low"
        default: return "medium"
    }
}
