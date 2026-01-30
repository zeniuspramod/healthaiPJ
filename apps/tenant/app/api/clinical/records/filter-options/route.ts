import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

export async function GET(req: Request) {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const prisma = await getDbClient()

        // Get all unique blood groups
        const bloodGroups = await prisma.patient.findMany({
            where: {
                tenantId: session.user.tenantId,
                bloodType: { not: null },
            },
            select: {
                bloodType: true,
            },
            distinct: ['bloodType'],
        })

        // Get all unique doctors
        const doctors = await prisma.user.findMany({
            where: {
                tenantId: session.user.tenantId,
                role: 'doctor',
            },
            select: {
                firstName: true,
                lastName: true,
            },
            orderBy: [
                { firstName: 'asc' },
                { lastName: 'asc' },
            ],
        })

        return NextResponse.json({
            bloodGroups: bloodGroups.map(p => p.bloodType).filter(Boolean),
            doctors: doctors.map(d => `${d.firstName} ${d.lastName}`),
        })
    } catch (error) {
        console.error("[FILTER_OPTIONS_GET]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
