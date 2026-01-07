
import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function GET(req: NextRequest) {
    const user = await getCurrentUser()
    if (!user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { searchParams } = new URL(req.url)
        const statusParam = searchParams.get("status")
        const search = searchParams.get("search")
        const date = searchParams.get("date")

        const tenantId = user.tenantId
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
                                criticalValueMax: true,
                                parameters: {
                                    select: {
                                        id: true,
                                        name: true,
                                        unit: true,
                                        minValue: true,
                                        maxValue: true
                                    }
                                }
                            }
                        },
                        package: {
                            select: {
                                id: true,
                                name: true,
                                code: true,
                                tests: {
                                    select: {
                                        test: {
                                            select: {
                                                id: true,
                                                name: true,
                                                code: true,
                                                parameters: {
                                                    select: {
                                                        id: true,
                                                        name: true,
                                                        unit: true,
                                                        minValue: true,
                                                        maxValue: true
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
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

        // Format orders to include synthesized normalRange
        const formattedOrders = orders.map(order => {
            const items = order.items.map(item => {
                const processParameters = (test: any, params: any[]) => {
                    return params.map(param => {
                        let normalRange = '-'

                        if (param.minValue !== null && param.maxValue !== null) {
                            normalRange = `${param.minValue} - ${param.maxValue} ${param.unit || ''}`
                        } else if (param.minValue !== null) {
                            normalRange = `> ${param.minValue} ${param.unit || ''}`
                        } else if (param.maxValue !== null) {
                            normalRange = `< ${param.maxValue} ${param.unit || ''}`
                        }

                        return {
                            ...param,
                            testName: test?.name || '',
                            referenceRange: normalRange.trim()
                        }
                    })
                }

                if (item.test) {
                    const parameters = processParameters(item.test, item.test.parameters)
                    return { ...item, test: { ...item.test, parameters } }
                }

                if (item.package) {
                    // Flatten parameters from all tests in the package
                    const allPackageParameters = item.package.tests.flatMap((pt: any) =>
                        processParameters(pt.test, pt.test.parameters)
                    )
                    return { ...item, package: { ...item.package, parameters: allPackageParameters } }
                }

                return item
            })
            return { ...order, items }
        })

        return NextResponse.json(formattedOrders)

    } catch (error: any) {
        console.error("Error fetching lab orders:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
