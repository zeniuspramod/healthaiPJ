import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"
import { generateQueueNumber, calculateQueuePosition } from "@/lib/utils/queue-generator"

export async function GET(req: Request) {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const userRole = session.user.role
        const userId = session.user.id

        const { searchParams } = new URL(req.url)
        const status = searchParams.get("status")
        const date = searchParams.get("date") || new Date().toISOString().split("T")[0]

        const startOfDay = new Date(date)
        startOfDay.setHours(0, 0, 0, 0)
        
        const endOfDay = new Date(date)
        endOfDay.setHours(23, 59, 59, 999)

        // Build where clause
        const whereClause: any = {
            tenantId: session.user.tenantId,
            visitDate: {
                gte: startOfDay,
                lte: endOfDay,
            },
        }

        // Only add status filter if it's not "all"

        const db = await getDbClient();
        if (status && status !== "all") {
            whereClause.status = status
        }

        // IMPORTANT: If user is a doctor, automatically filter to show only their visits
        if (userRole === "doctor") {
            whereClause.doctorId = userId
        }

        const visits = await db.outpatientVisit.findMany({
            where: whereClause,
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

        // Fetch doctor information for each visit
        const visitsWithDoctors = await Promise.all(
            visits.map(async (visit) => {
                const doctor = await db.user.findUnique({
                    where: { id: visit.doctorId },
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                    },
                })

                const position = await calculateQueuePosition(
                    session.user.tenantId,
                    visit.visitDate,
                    visit.queueNumber
                )

                return {
                    ...visit,
                    doctor,
                    queuePosition: position,
                }
            })
        )

        return NextResponse.json(visitsWithDoctors)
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

        const db = await getDbClient();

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
