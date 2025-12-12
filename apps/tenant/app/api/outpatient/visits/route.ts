import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { db } from "@/lib/db"
import { generateQueueNumber, calculateQueuePosition } from "@/lib/utils/queue-generator"

export async function GET(req: Request) {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { searchParams } = new URL(req.url)
        const status = searchParams.get("status") || "waiting"
        const date = searchParams.get("date") || new Date().toISOString().split("T")[0]

        const startOfDay = new Date(date)
        startOfDay.setHours(0, 0, 0, 0)
        
        const endOfDay = new Date(date)
        endOfDay.setHours(23, 59, 59, 999)

        const visits = await db.outpatientVisit.findMany({
            where: {
                tenantId: session.user.tenantId,
                status: status,
                visitDate: {
                    gte: startOfDay,
                    lte: endOfDay,
                },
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
            orderBy: {
                queueNumber: "asc",
            },
        })

        // Calculate queue position for each visit
        const visitsWithPosition = await Promise.all(
            visits.map(async (visit) => {
                const position = await calculateQueuePosition(
                    session.user.tenantId,
                    visit.visitDate,
                    visit.queueNumber
                )
                return {
                    ...visit,
                    queuePosition: position,
                }
            })
        )

        return NextResponse.json(visitsWithPosition)
    } catch (error) {
        console.error("[VISITS_GET]", error)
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
            visitType,
            chiefComplaint,
        } = body

        if (!patientId || !doctorId || !visitDate || !visitType) {
            return new NextResponse("Missing required fields", { status: 400 })
        }

        // Validate visit type
        const validVisitTypes = ["emergency", "new", "follow-up"]
        if (!validVisitTypes.includes(visitType.toLowerCase())) {
            return new NextResponse(
                `Invalid visit type. Must be one of: ${validVisitTypes.join(", ")}`,
                { status: 400 }
            )
        }

        // Generate queue number based on visit type and priority
        const queueNumber = await generateQueueNumber(
            session.user.tenantId,
            new Date(visitDate),
            visitType
        )

        const visit = await db.outpatientVisit.create({
            data: {
                tenantId: session.user.tenantId,
                patientId,
                doctorId,
                visitDate: new Date(visitDate),
                visitType,
                status: "waiting",
                queueNumber,
                checkInTime: new Date(),
                chiefComplaint,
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
        })

        // Calculate initial queue position
        const queuePosition = await calculateQueuePosition(
            session.user.tenantId,
            visit.visitDate,
            visit.queueNumber
        )

        return NextResponse.json({
            ...visit,
            queuePosition,
        })
    } catch (error) {
        console.error("[VISITS_POST]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
