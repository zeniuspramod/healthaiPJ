import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

export async function POST(req: Request) {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const body = await req.json()
        const { visitId, patientId, orderDate, priority, clinicalNotes, testIds } = body

        if (!visitId || !patientId || !testIds || !testIds.length) {
            return new NextResponse("Missing required fields", { status: 400 })
        }

        const prisma = await getDbClient()

        // Generate a simple order number (in production this should be more robust)
        const orderNumber = `LAB-${Date.now()}-${Math.floor(Math.random() * 1000)}`

        const labOrder = await prisma.labOrder.create({
            data: {
                tenantId: session.user.tenantId,
                patientId,
                doctorId: session.user.id,
                orderNumber,
                testCode: testIds.map((t: any) => t.id).join(','), // Required field
                testName: testIds.map((t: any) => t.name).join(', '), // Required field
                orderDate: new Date(orderDate || new Date()),
                status: "ordered",
                priority: priority || "routine",
                clinicalNotes,
                results: {
                    create: testIds.map((test: any) => ({
                        tenantId: session.user.tenantId,
                        testId: test.id,
                        testName: test.name,
                        patientId,
                        resultDate: new Date(),
                        status: "pending",
                        reportedBy: session.user.id,
                        reportedDate: new Date(),
                        updatedAt: new Date(),
                    }))
                }
            },
            include: {
                results: true
            }
        })

        return NextResponse.json(labOrder)
    } catch (error) {
        console.error("[LAB_ORDER_POST]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
