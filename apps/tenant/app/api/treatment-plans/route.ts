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
    const status = searchParams.get("status")

    const whereClause: any = {
      tenantId: session.user.tenantId,
    }

    if (patientId) {
      whereClause.patientId = patientId
    }

    if (status && status !== "all") {
      whereClause.status = status
    }

    const db = await getDbClient();
    const plans = await db.treatmentPlan.findMany({
      where: whereClause,
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            dateOfBirth: true,
            gender: true,
            mrn: true,
          },
        },
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: {
        startDate: "desc",
      },
    })

    return NextResponse.json({ plans })
  } catch (error) {
    console.error("[TREATMENT_PLANS_GET]", error)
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
      goals,
      medications,
      procedures,
      followUp,
      startDate,
      endDate,
      status,
    } = body

    if (!patientId || !doctorId || !diagnosis || !startDate || !status) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    const db = await getDbClient();
    const plan = await db.treatmentPlan.create({
      data: {
        tenantId: session.user.tenantId,
        patientId,
        doctorId,
        diagnosis,
        goals: goals || "",
        medications: medications || "",
        procedures: procedures || "",
        followUp: followUp || "",
        startDate: new Date(startDate),
        endDate: endDate ? new Date(endDate) : null,
        status,
      },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            dateOfBirth: true,
            gender: true,
            mrn: true,
          },
        },
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    return NextResponse.json(plan)
  } catch (error) {
    console.error("[TREATMENT_PLANS_POST]", error)
    return NextResponse.json(
      { error: "Failed to create treatment plan" },
      { status: 500 }
    )
  }
}
