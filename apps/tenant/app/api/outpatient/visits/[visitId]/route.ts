import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

export async function GET(
    req: Request,
    props: { params: Promise<{ visitId: string }> }
) {
    const params = await props.params;
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const prisma = await getDbClient()

        const visit = await prisma.outpatientVisit.findUnique({
            where: {
                id: params.visitId,
                tenantId: session.user.tenantId,
            },
            include: {
                patient: true,
            },
        })

        if (!visit) {
            return new NextResponse("Visit not found", { status: 404 })
        }

        // Fetch doctor separately
        const doctor = await prisma.user.findUnique({
            where: { id: visit.doctorId },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true,
            },
        })

        return NextResponse.json({ ...visit, doctor })
    } catch (error) {
        console.error("[VISIT_GET]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

export async function PATCH(
    req: Request,
    props: { params: Promise<{ visitId: string }> }
) {
    const params = await props.params;
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const body = await req.json()
        const {
            status,
            diagnosis,
            notes,
            bloodPressure,
            heartRate,
            temperature,
            respiratoryRate,
            oxygenSaturation,
            weight,
            consultationStartTime,
            consultationEndTime,
        } = body

        const prisma = await getDbClient()

        const visit = await prisma.outpatientVisit.update({
            where: {
                id: params.visitId,
                tenantId: session.user.tenantId,
            },
            data: {
                status,
                diagnosis,
                notes,
                bloodPressure,
                heartRate: heartRate === "" ? null : (heartRate && !isNaN(parseInt(heartRate)) ? parseInt(heartRate) : undefined),
                temperature: temperature === "" ? null : (temperature && !isNaN(parseFloat(temperature)) ? parseFloat(temperature) : undefined),
                respiratoryRate: respiratoryRate === "" ? null : (respiratoryRate && !isNaN(parseInt(respiratoryRate)) ? parseInt(respiratoryRate) : undefined),
                oxygenSaturation: oxygenSaturation === "" ? null : (oxygenSaturation && !isNaN(parseFloat(oxygenSaturation)) ? parseFloat(oxygenSaturation) : undefined),
                weight: weight === "" ? null : (weight && !isNaN(parseFloat(weight)) ? parseFloat(weight) : undefined),
                consultationStartTime: consultationStartTime ? new Date(consultationStartTime) : undefined,
                consultationEndTime: consultationEndTime ? new Date(consultationEndTime) : undefined,
            },
            include: {
                patient: true,
            },
        })

        // Fetch doctor separately
        const doctor = await prisma.user.findUnique({
            where: { id: visit.doctorId },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true,
            },
        })

        return NextResponse.json({ ...visit, doctor })
    } catch (error) {
        console.error("[VISIT_PATCH]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}