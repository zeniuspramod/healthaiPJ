import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

export async function GET(
    req: Request,
    props: { params: Promise<{ id: string }> }
) {
    const params = await props.params;
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const prisma = await getDbClient()
        const plan = await prisma.treatmentPlan.findUnique({
            where: {
                id: params.id,
                tenantId: session.user.tenantId,
            },
            include: {
                patient: true,
                doctor: true,
                interventions: true,
                medications: true,
                careTeam: true,
            },
        })

        if (!plan) {
            return new NextResponse("Treatment Plan not found", { status: 404 })
        }

        return NextResponse.json(plan)
    } catch (error) {
        console.error("[PLAN_GET]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

export async function PATCH(
    req: Request,
    props: { params: Promise<{ id: string }> }
) {
    const params = await props.params;
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const body = await req.json()
        const {
            diagnosis,
            startDate,
            endDate,
            status,
            notes,
        } = body

        const prisma = await getDbClient()
        const plan = await prisma.treatmentPlan.update({
            where: {
                id: params.id,
                tenantId: session.user.tenantId,
            },
            data: {
                diagnosis,
                startDate: startDate ? new Date(startDate) : undefined,
                endDate: endDate ? new Date(endDate) : undefined,
                status,
                notes,
            },
            include: {
                goals: true,
                interventions: true,
                medications: true,
            },
        })

        return NextResponse.json(plan)
    } catch (error) {
        console.error("[PLAN_PATCH]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

export async function DELETE(
    req: Request,
    props: { params: Promise<{ id: string }> }
) {
    const params = await props.params;
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const prisma = await getDbClient()
        await prisma.treatmentPlan.delete({
            where: {
                id: params.id,
                tenantId: session.user.tenantId,
            },
        })

        return new NextResponse(null, { status: 204 })
    } catch (error) {
        console.error("[PLAN_DELETE]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}