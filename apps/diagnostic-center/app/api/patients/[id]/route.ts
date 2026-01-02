
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function GET(req: NextRequest, props: { params: Promise<{ id: string }> }) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const params = await props.params
        const { id } = params
        const tenantId = session.user.tenantId
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Fetch primary patient details with relations
        const patient = await db.patient.findUnique({
            where: { id },
            include: {
                labOrders: {
                    orderBy: { createdAt: 'desc' },
                    take: 10,
                    include: {
                        items: true,
                        results: true
                    }
                },
                appointments: {
                    orderBy: { appointmentDate: 'desc' },
                    take: 5
                }
            }
        })

        if (!patient || patient.tenantId !== tenantId) {
            return new NextResponse("Patient not found", { status: 404 })
        }

        // Fetch "Family Members" - other patients with the same phone number
        let familyMembers: any[] = []
        if (patient.phone) {
            familyMembers = await db.patient.findMany({
                where: {
                    tenantId,
                    phone: patient.phone,
                    id: { not: patient.id } // Exclude self
                },
                select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    gender: true,
                    age: true,
                    dateOfBirth: true,
                    mrn: true
                }
            })
        }

        return NextResponse.json({
            ...patient,
            familyMembers
        })

    } catch (error: any) {
        console.error("Error fetching patient profile:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
