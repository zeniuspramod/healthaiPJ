import { NextResponse } from "next/server"
import prisma from "@/lib/db"
import { auth } from "@/auth"
import { z } from "zod"

const updateTriageSchema = z.object({
    status: z.enum(["waiting", "in-progress", "completed", "cancelled"]).optional(),
    triageLevel: z.coerce.number().min(1).max(5).optional(),
    assignedDoctor: z.string().optional(),
    temperature: z.coerce.number().optional(),
    bloodPressure: z.string().optional(),
    heartRate: z.coerce.number().optional(),
    respiratoryRate: z.coerce.number().optional(),
    oxygenSaturation: z.coerce.number().optional(),
    notes: z.string().optional(),
})

export async function GET(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { id } = await params

        const triageAssessment = await prisma.triageAssessment.findUnique({
            where: {
                id,
            },
            include: {
                patient: true,
            },
        })

        if (!triageAssessment) {
            return new NextResponse("Not Found", { status: 404 })
        }

        if (triageAssessment.patient.tenantId !== session.user.tenantId) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        return NextResponse.json(triageAssessment)
    } catch (error) {
        console.error("[TRIAGE_GET_ID]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

export async function PUT(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { id } = await params
        const body = await req.json()
        const validatedData = updateTriageSchema.parse(body)

        const existingAssessment = await prisma.triageAssessment.findUnique({
            where: { id },
            include: { patient: true }
        })

        if (!existingAssessment) {
            return new NextResponse("Not Found", { status: 404 })
        }

        if (existingAssessment.patient.tenantId !== session.user.tenantId) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const triageAssessment = await prisma.triageAssessment.update({
            where: {
                id,
            },
            data: validatedData,
        })

        return NextResponse.json(triageAssessment)
    } catch (error) {
        if (error instanceof z.ZodError) {
            return new NextResponse("Invalid request data", { status: 422 })
        }
        console.error("[TRIAGE_PUT]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { id } = await params

        const existingAssessment = await prisma.triageAssessment.findUnique({
            where: { id },
            include: { patient: true }
        })

        if (!existingAssessment) {
            return new NextResponse("Not Found", { status: 404 })
        }

        if (existingAssessment.patient.tenantId !== session.user.tenantId) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        await prisma.triageAssessment.delete({
            where: {
                id,
            },
        })

        return new NextResponse(null, { status: 204 })
    } catch (error) {
        console.error("[TRIAGE_DELETE]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
