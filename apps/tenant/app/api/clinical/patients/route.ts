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
        const patients = await prisma.patient.findMany({
            where: {
                tenantId: session.user.tenantId,
            },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                mrn: true,
            },
            orderBy: [
                { firstName: "asc" },
                { lastName: "asc" },
            ],
        })

        return NextResponse.json(patients)
    } catch (error) {
        console.error("[PATIENTS_GET]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
