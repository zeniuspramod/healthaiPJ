
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function GET(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { searchParams } = new URL(req.url)
        const statusParam = searchParams.get("status")
        const search = searchParams.get("search")
        const date = searchParams.get("date")

        const tenantId = session.user.tenantId
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Build where clause
        const where: any = {
            tenantId
        }

        // Filter by status
        if (statusParam) {
            const statuses = statusParam.split(',')
            where.status = { in: statuses }
        }

        // Search by order number or patient name
        if (search) {
            where.OR = [
                { orderNumber: { contains: search, mode: 'insensitive' } },
                { reportNumber: { contains: search, mode: 'insensitive' } },
                {
                    patient: {
                        OR: [
                            { firstName: { contains: search, mode: 'insensitive' } },
                            { lastName: { contains: search, mode: 'insensitive' } },
                            { phone: { contains: search } }
                        ]
                    }
                }
            ]
        }

        // Filter by date
        if (date) {
            const startOfDay = new Date(date)
            startOfDay.setHours(0, 0, 0, 0)
            const endOfDay = new Date(date)
            endOfDay.setHours(23, 59, 59, 999)

            where.createdAt = {
                gte: startOfDay,
                lte: endOfDay
            }
        }

        // Fetch lab orders with all necessary relations
        const orders = await db.labOrder.findMany({
            where,
            include: {
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        phone: true,
                        gender: true,
                        age: true,
                        mrn: true
                    }
                },
                items: {
                    include: {
                        test: {
                            select: {
                                id: true,
                                name: true,
                                code: true,
                                sampleType: true,
                                criticalValueMin: true,
                                criticalValueMax: true
                            }
                        },
                        package: {
                            select: {
                                id: true,
                                name: true,
                                code: true
                            }
                        }
                    }
                },
                results: {
                    select: {
                        id: true,
                        reportNumber: true,
                        reportDate: true,
                        status: true,
                        hasCriticalValues: true,
                        items: {
                            select: {
                                id: true,
                                testName: true,
                                parameter: true,
                                value: true,
                                unit: true,
                                normalRange: true,
                                flag: true,
                                isCritical: true
                            }
                        }
                    }
                },
                samples: {
                    select: {
                        id: true,
                        barcodeNumber: true,
                        sampleType: true,
                        status: true,
                        collectedAt: true,
                        collectedBy: true
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            },
            take: 100 // Limit results
        })

        return NextResponse.json(orders)

    } catch (error: any) {
        console.error("Error fetching lab orders:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
