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

    const whereClause: any = {
      tenantId: session.user.tenantId,
    }

    if (patientId) {
      whereClause.patientId = patientId
    }

    const db = await getDbClient();
    const records = await db.medicalRecord.findMany({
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
        visitDate: "desc",
      },
    })

    return NextResponse.json({ records })
  } catch (error) {
    console.error("[MEDICAL_RECORDS_GET]", error)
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
      chiefComplaint,
      symptoms,
      diagnosis,
      prescription,
      notes,
    } = body

    if (!patientId || !doctorId || !visitDate || !chiefComplaint || !diagnosis || !notes) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    const db = await getDbClient();

    const record = await db.medicalRecord.create({
      data: {
        tenantId: session.user.tenantId,
        patientId,
        doctorId,
        visitDate: new Date(visitDate),
        chiefComplaint,
        symptoms: symptoms || "",
        diagnosis,
        prescription: prescription || "",
        notes,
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

    return NextResponse.json(record)
  } catch (error) {
    console.error("[MEDICAL_RECORDS_POST]", error)
    return NextResponse.json(
      { error: "Failed to create medical record" },
      { status: 500 }
    )
  }
}
