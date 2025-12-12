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

        const plans = await db.treatmentPlan.findMany({
            where: {
                tenantId: session.user.tenantId,
                patientId,
            },
            include: {
                goals: true,
                interventions: true,
                medications: true,
                doctor: {
                    select: {
                        firstName: true,
                        lastName: true,
                    }
                }
            },
            orderBy: {
                startDate: "desc",
            },
        })

        return NextResponse.json(plans)
    } catch (error) {
        console.error("[PLANS_GET]", error)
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
            diagnosis,
            startDate,
            status,
            goals, // Array of goal objects
        } = body

        if (!patientId || !doctorId || !diagnosis || !startDate) {
            return new NextResponse("Missing required fields", { status: 400 })
        }

        const plan = await db.treatmentPlan.create({
            data: {
                tenantId: session.user.tenantId,
                patientId,
                doctorId,
                diagnosis,
                startDate: new Date(startDate),
                status: status || "active",
                goals: {
                    create: goals?.map((goal: any) => ({
                        description: goal.description,
                        targetDate: new Date(goal.targetDate),
                        status: "not-started",
                    })),
                },
            },
            include: {
                goals: true,
            },
        })

        return NextResponse.json(plan)
    } catch (error) {
        console.error("[PLANS_POST]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
