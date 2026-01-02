
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function GET(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { db } = await getDiagnosticTenantContext(session.user.tenantId)

        const todayStart = new Date()
        todayStart.setHours(0, 0, 0, 0)

        const todayEnd = new Date()
        todayEnd.setHours(23, 59, 59, 999)

        // 1. Today's Appointments
        const todayAppointments = await db.appointment.count({
            where: {
                tenantId: session.user.tenantId,
                appointmentDate: {
                    gte: todayStart,
                    lte: todayEnd
                },
                status: { not: 'cancelled' }
            }
        })

        // 2. Completed Today
        const completedToday = await db.appointment.count({
            where: {
                tenantId: session.user.tenantId,
                appointmentDate: {
                    gte: todayStart,
                    lte: todayEnd
                },
                status: 'completed'
            }
        })

        // 3. Pending Results
        const pendingResults = await db.labOrder.count({
            where: {
                tenantId: session.user.tenantId,
                status: { in: ['pending', 'processing'] }
            }
        })

        // 4. Sample Collection
        const sampleCollection = await db.labOrder.count({
            where: {
                tenantId: session.user.tenantId,
                status: 'pending'
            }
        })

        // 5. Total Patients
        const totalPatients = await db.patient.count({
            where: {
                tenantId: session.user.tenantId
            }
        })

        // 6. Revenue Calculation
        const revenue = {
            today: 0,
            week: 0,
            month: 0
        }

        const sumPayments = async (start: Date, end: Date) => {
            const payments = await db.payment.aggregate({
                where: {
                    tenantId: session.user.tenantId,
                    createdAt: {
                        gte: start,
                        lte: end
                    }
                },
                _sum: {
                    paidAmount: true
                }
            })
            return payments._sum.paidAmount || 0
        }

        const weekStart = new Date()
        weekStart.setDate(weekStart.getDate() - 7)

        const monthStart = new Date()
        monthStart.setMonth(monthStart.getMonth() - 1)

        revenue.today = await sumPayments(todayStart, todayEnd)
        revenue.week = await sumPayments(weekStart, todayEnd)
        revenue.month = await sumPayments(monthStart, todayEnd)

        // 7. Analytics Metrics (using new timestamp fields)

        // Average Waiting Time (queue join to processing start)
        const labOrdersWithWaitTime = await db.labOrder.findMany({
            where: {
                tenantId: session.user.tenantId,
                queueJoinedAt: { not: null },
                processingStartedAt: { not: null },
                createdAt: { gte: weekStart }
            },
            select: {
                queueJoinedAt: true,
                processingStartedAt: true
            }
        })

        const avgWaitingTime = labOrdersWithWaitTime.length > 0
            ? labOrdersWithWaitTime.reduce((sum, order) => {
                const wait = order.processingStartedAt!.getTime() - order.queueJoinedAt!.getTime()
                return sum + wait
            }, 0) / labOrdersWithWaitTime.length / 60000
            : 0

        // Average TAT (check-in to results released)
        const labOrdersWithTAT = await db.labOrder.findMany({
            where: {
                tenantId: session.user.tenantId,
                checkedInAt: { not: null },
                resultsReleasedAt: { not: null },
                createdAt: { gte: weekStart }
            },
            select: {
                checkedInAt: true,
                resultsReleasedAt: true
            }
        })

        const avgTAT = labOrdersWithTAT.length > 0
            ? labOrdersWithTAT.reduce((sum, order) => {
                const tat = order.resultsReleasedAt!.getTime() - order.checkedInAt!.getTime()
                return sum + tat
            }, 0) / labOrdersWithTAT.length / 3600000
            : 0

        // Sample Collection Efficiency
        const sampleCollectionMetrics = await db.labOrder.findMany({
            where: {
                tenantId: session.user.tenantId,
                sampleCollectionStartedAt: { not: null },
                sampleCollectedAt: { not: null },
                createdAt: { gte: weekStart }
            },
            select: {
                sampleCollectionStartedAt: true,
                sampleCollectedAt: true
            }
        })

        const avgSampleCollectionTime = sampleCollectionMetrics.length > 0
            ? sampleCollectionMetrics.reduce((sum, order) => {
                const time = order.sampleCollectedAt!.getTime() - order.sampleCollectionStartedAt!.getTime()
                return sum + time
            }, 0) / sampleCollectionMetrics.length / 60000
            : 0

        // Processing Time
        const processingMetrics = await db.labOrder.findMany({
            where: {
                tenantId: session.user.tenantId,
                processingStartedAt: { not: null },
                processingCompletedAt: { not: null },
                createdAt: { gte: weekStart }
            },
            select: {
                processingStartedAt: true,
                processingCompletedAt: true
            }
        })

        const avgProcessingTime = processingMetrics.length > 0
            ? processingMetrics.reduce((sum, order) => {
                const time = order.processingCompletedAt!.getTime() - order.processingStartedAt!.getTime()
                return sum + time
            }, 0) / processingMetrics.length / 3600000
            : 0

        // Imaging Efficiency
        const imagingMetrics = await db.imagingOrder.findMany({
            where: {
                tenantId: session.user.tenantId,
                imagingStartedAt: { not: null },
                imagingCompletedAt: { not: null },
                createdAt: { gte: weekStart }
            },
            select: {
                imagingStartedAt: true,
                imagingCompletedAt: true
            }
        })

        const avgImagingTime = imagingMetrics.length > 0
            ? imagingMetrics.reduce((sum, order) => {
                const time = order.imagingCompletedAt!.getTime() - order.imagingStartedAt!.getTime()
                return sum + time
            }, 0) / imagingMetrics.length / 60000
            : 0

        // Commission Tracking
        const pendingCommission = await db.commissionLedger.aggregate({
            where: {
                tenantId: session.user.tenantId,
                status: 'pending'
            },
            _sum: {
                commissionAmount: true
            }
        })

        return NextResponse.json({
            todayAppointments,
            pendingResults,
            sampleCollection,
            totalPatients,
            completedToday,
            revenue,
            analytics: {
                avgWaitingTime: Math.round(avgWaitingTime), // minutes
                avgTAT: Math.round(avgTAT * 10) / 10, // hours (1 decimal)
                avgSampleCollectionTime: Math.round(avgSampleCollectionTime), // minutes
                avgProcessingTime: Math.round(avgProcessingTime * 10) / 10, // hours (1 decimal)
                avgImagingTime: Math.round(avgImagingTime), // minutes
                pendingCommission: pendingCommission._sum.commissionAmount || 0
            }
        })

    } catch (error: any) {
        console.error("Error fetching dashboard stats:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
