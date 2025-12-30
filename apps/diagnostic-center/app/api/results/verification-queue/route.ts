
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function GET(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const tenantId = session.user.tenantId
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Fetch lab orders that have results pending verification
        const orders = await db.labOrder.findMany({
            where: {
                tenantId,
                status: {
                    in: ["pending_verification", "results_entered"]
                }
            },
            include: {
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        mrn: true
                    }
                },
                order: {
                    select: {
                        id: true,
                        orderNumber: true,
                        items: {
                            include: {
                                test: {
                                    select: {
                                        id: true,
                                        name: true,
                                        code: true
                                    }
                                }
                            }
                        }
                    }
                },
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
                },
                enteredByUser: {
                    select: {
                        firstName: true,
                        lastName: true
                    }
                }
            },
            orderBy: {
                updatedAt: 'asc'
            }
        })

        // Transform to verification queue format
        const verificationQueue = orders.map(order => {
            // Check for critical values
            const hasCriticalValues = order.results?.some(result => {
                if (!result.value || !result.isCritical) return result.isCritical || false

                const numValue = parseFloat(result.value)
                if (isNaN(numValue)) return false

                // Find the test from items to get critical ranges
                const testItem = order.items?.find(item => item.test?.name === result.testName)
                if (!testItem?.test) return false

                const { criticalValueMin, criticalValueMax } = testItem.test
                if (criticalValueMin !== null && numValue < criticalValueMin) return true
                if (criticalValueMax !== null && numValue > criticalValueMax) return true
                return false
            }) || false

            return {
                id: order.id,
                reportNumber: order.reportNumber || order.orderNumber,
                patientName: `${order.patient.firstName} ${order.patient.lastName}`,
                tests: order.items?.map(item => item.test?.name || item.name) || [],
                status: order.status,
                priority: hasCriticalValues ? 'urgent' : (order.priority || 'normal'),
                submittedBy: order.enteredByUser
                    ? `${order.enteredByUser.firstName} ${order.enteredByUser.lastName}`
                    : 'Unknown',
                submittedAt: order.updatedAt.toISOString(),
                hasCriticalValues
            }
        })

        return NextResponse.json(verificationQueue)

    } catch (error: any) {
        console.error("Error fetching verification queue:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
