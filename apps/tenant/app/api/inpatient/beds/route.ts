import { NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/db"
import { withLicense } from "@/lib/middleware/license-validation"

export const GET = withLicense('inpatient', async (req: Request) => {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { searchParams } = new URL(req.url)
        const wardId = searchParams.get("wardId")
        const status = searchParams.get("status")

        const where: any = {
            tenantId: session.user.tenantId,
        }

        if (wardId && wardId !== "all") {
            where.wardId = wardId
        }

        if (status && status !== "all") {
            where.status = status
        }

        const beds = await prisma.bed.findMany({
            where,
            include: {
                ward: true,
            },
            orderBy: {
                bedNumber: "asc",
            },
        })

        return NextResponse.json({ beds })
    } catch (error) {
        console.error("[BEDS_GET]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
})

export const POST = withLicense('inpatient', async (req: Request) => {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const body = await req.json()
        const { wardId, bedNumber, dailyRate, features } = body

        if (!wardId || !bedNumber) {
            return new NextResponse("Missing required fields", { status: 400 })
        }

        const bed = await prisma.bed.create({
            data: {
                tenantId: session.user.tenantId,
                wardId,
                bedNumber,
                status: "available",
                dailyRate: dailyRate || 100,
                features: features || [],
            },
        })

        return NextResponse.json(bed)
    } catch (error) {
        console.error("[BEDS_POST]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
})


