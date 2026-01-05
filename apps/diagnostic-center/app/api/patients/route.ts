
import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function GET(req: NextRequest) {
    const user = await getCurrentUser()
    if ( !user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { searchParams } = new URL(req.url)
        const search = searchParams.get("search")

        const { db } = await getDiagnosticTenantContext(user.tenantId)

        const where: any = {
            tenantId: user.tenantId,
            isActive: true
        }

        if (search) {
            where.OR = [
                { firstName: { contains: search, mode: 'insensitive' } },
                { lastName: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search } },
                // { email: { contains: search, mode: 'insensitive' } } // Optional
            ]
        }

        const patients = await db.patient.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            take: 50 // Limit results
        })

        return NextResponse.json(patients)
    } catch (error: any) {
        console.error("Error fetching patients:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
