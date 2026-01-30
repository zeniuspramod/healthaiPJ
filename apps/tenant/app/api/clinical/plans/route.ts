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
        const patientId = searchParams.get("patientId")

        if (!patientId) {
            return new NextResponse("Patient ID is required", { status: 400 })
        }

        const db = await getDbClient();
        const plans = await db.treatmentPlan.findMany({
            where: {
                // @ts-ignore
                tenantId: session.user.tenantId,
                patientId,
            },
            include: {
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

        const db = await getDbClient();
        const plan = await db.treatmentPlan.create({
            data: {
                // @ts-ignore
                tenantId: session.user.tenantId,
                patientId,
                doctorId,
                diagnosis,
                startDate: new Date(startDate),
                status: status || "active",
                goals: JSON.stringify(goals?.map((goal: any) => ({
                    description: goal.description,
                    targetDate: new Date(goal.targetDate),
                    status: "not-started",
                })) || []),
            },

        })

        return NextResponse.json(plan)
    } catch (error) {
        console.error("[PLANS_POST]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
